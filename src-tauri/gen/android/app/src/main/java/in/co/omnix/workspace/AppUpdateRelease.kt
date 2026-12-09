package `in`.co.omnix.workspace

import android.content.Context
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.content.pm.Signature
import android.os.Build
import androidx.core.content.pm.PackageInfoCompat
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.net.URI
import java.security.MessageDigest
import javax.net.ssl.HttpsURLConnection

internal class UpdateCheckDeferred(val retryAt: Long) : IOException()

internal data class AppUpdateRelease(val version: String, val notes: String, val digest: String, val size: Long) {
    val asset: String get() = if (BuildConfig.DEBUG) "omnix-android-debug.apk" else "omnix-android.apk"
    val url: String get() = "https://github.com/${BuildConfig.UPDATE_REPOSITORY}/releases/download/v$version/$asset"
    val filename: String get() = "omnix-$version-${digest.take(12)}.apk"

    fun encode() = JSONObject().put("version", version).put("notes", notes)
        .put("digest", digest).put("size", size).toString()

    companion object {
        private val versionPattern = Regex("(0|[1-9][0-9]{0,8})\\.(0|[1-9][0-9]{0,8})\\.(0|[1-9][0-9]{0,8})")
        private val digestPattern = Regex("[0-9a-f]{64}")
        private const val MAX_APK_BYTES = 512L * 1024 * 1024

        internal fun isNewer(candidate: String, installed: String): Boolean {
            if (!versionPattern.matches(candidate)) return false
            val installedCore = installed.substringBefore('+').substringBefore('-')
            if (!versionPattern.matches(installedCore)) return false
            val first = candidate.split('.')
            val second = installedCore.split('.')
            for (index in first.indices) {
                val order = first[index].toInt().compareTo(second[index].toInt())
                if (order != 0) return order > 0
            }
            return '-' in installed.substringBefore('+')
        }

        internal fun stored(value: String?): AppUpdateRelease? {
            if (value == null) return null
            val json = runCatching { JSONObject(value) }.getOrNull() ?: return null
            return fromMetadata(json.optString("version"), json.optString("notes"),
                json.optString("digest"), json.optLong("size"))
        }

        private fun fromMetadata(version: String, notes: String, digest: String, size: Long): AppUpdateRelease? {
            if (!isNewer(version, BuildConfig.VERSION_NAME) || !digestPattern.matches(digest) ||
                size !in 1..MAX_APK_BYTES) return null
            return AppUpdateRelease(version, notes.trim().take(5000), digest, size)
        }

        internal fun fromRelease(release: JSONObject): AppUpdateRelease? {
            if (release.optBoolean("draft", true) || release.optBoolean("prerelease", true)) return null
            val tag = release.optString("tag_name")
            if (!tag.startsWith('v') || !isNewer(tag.drop(1), BuildConfig.VERSION_NAME)) return null
            val assets = release.optJSONArray("assets") ?: return null
            for (index in 0 until assets.length()) {
                val item = assets.optJSONObject(index) ?: continue
                val digest = item.optString("digest")
                if (!digest.startsWith("sha256:")) continue
                val update = fromMetadata(tag.drop(1), release.optString("body"), digest.drop(7), item.optLong("size"))
                    ?: continue
                if (item.optString("name") == update.asset && item.optString("state") == "uploaded" &&
                    item.optString("browser_download_url") == update.url) return update
            }
            return null
        }

        fun latest(): AppUpdateRelease? {
            val endpoint = URI.create("https://api.github.com/repos/${BuildConfig.UPDATE_REPOSITORY}/releases/latest")
            val connection = endpoint.toURL().openConnection() as HttpsURLConnection
            try {
                connection.instanceFollowRedirects = false
                connection.connectTimeout = 8_000
                connection.readTimeout = 8_000
                connection.setRequestProperty("Accept", "application/vnd.github+json")
                connection.setRequestProperty("User-Agent", "Omnix-Android/${BuildConfig.VERSION_NAME}")
                val status = connection.responseCode
                if (status == 403 || status == 429) {
                    val now = System.currentTimeMillis()
                    val retryAfter = connection.getHeaderField("Retry-After")?.toLongOrNull()
                    val reset = if (connection.getHeaderField("X-RateLimit-Remaining") == "0") {
                        connection.getHeaderField("X-RateLimit-Reset")?.toLongOrNull()
                    } else null
                    val retry = retryAfter?.takeIf { it in 0..(Long.MAX_VALUE - now) / 1000 }
                        ?.let { now + it * 1000 }
                    val resetTime = reset?.takeIf { it in 0..Long.MAX_VALUE / 1000 }?.let { it * 1000 }
                    throw UpdateCheckDeferred(maxOf(now + 15 * 60_000L, retry ?: 0, resetTime ?: 0))
                }
                if (status != 200) throw IOException("The update source is unavailable.")
                val data = connection.inputStream.use { input ->
                    val limit = 1_048_576
                    val body = java.io.ByteArrayOutputStream()
                    val buffer = ByteArray(8192)
                    while (true) {
                        val count = input.read(buffer)
                        if (count == -1) break
                        if (body.size() + count > limit) throw IOException("The release response is too large.")
                        body.write(buffer, 0, count)
                    }
                    body.toString(Charsets.UTF_8.name())
                }
                return fromRelease(JSONObject(data))
            } finally {
                connection.disconnect()
            }
        }
    }
}

@Suppress("DEPRECATION")
internal fun verifyUpdatePackage(context: Context, update: AppUpdateRelease, file: File) {
    if (!file.isFile || file.length() != update.size) throw IOException("The download is incomplete.")
    val hash = MessageDigest.getInstance("SHA-256")
    file.inputStream().buffered().use { input ->
        val buffer = ByteArray(65_536)
        while (true) {
            val count = input.read(buffer)
            if (count == -1) break
            hash.update(buffer, 0, count)
        }
    }
    val actual = hash.digest().joinToString("") { "%02x".format(it.toInt() and 0xff) }
    if (actual != update.digest) throw IOException("The update checksum didn’t match.")

    val manager = context.packageManager
    val modern = Build.VERSION.SDK_INT >= 28
    val flags = if (modern) PackageManager.GET_SIGNING_CERTIFICATES else PackageManager.GET_SIGNATURES
    val installed = manager.getPackageInfo(context.packageName, flags)
    val candidate = manager.getPackageArchiveInfo(file.absolutePath, flags)
    if (candidate == null || candidate.packageName != installed.packageName ||
        candidate.versionName != update.version ||
        PackageInfoCompat.getLongVersionCode(candidate) <= PackageInfoCompat.getLongVersionCode(installed)) {
        throw IOException("This APK isn’t a newer Omnix build for your app.")
    }
    fun signers(info: PackageInfo): Set<Signature> =
        (if (modern) info.signingInfo?.apkContentsSigners else info.signatures).orEmpty().toSet()
    val original = signers(installed)
    if (original.isEmpty() || signers(candidate) != original) {
        throw IOException("This APK uses a different signing key from your installed app.")
    }
}
