package `in`.co.omnix.workspace

import android.app.DownloadManager
import android.content.Context
import android.content.SharedPreferences
import android.net.Uri
import android.os.Environment
import androidx.annotation.Keep
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import java.io.File
import java.io.IOException
import java.util.concurrent.TimeUnit

internal object AndroidAppUpdates {
    const val RELEASE = "release"
    private const val AUTOMATIC = "automatic"
    private const val DOWNLOAD_ID = "downloadId"
    private const val AUTOMATIC_DOWNLOAD = "automaticDownload"
    private const val LAST_CHECK = "lastCheck"
    private const val RETRY_AT = "retryAt"
    private const val CHECK_FAILED = "checkFailed"
    private const val CHECK_WORK = "omnix-update-check"
    private const val PERIODIC_WORK = "omnix-automatic-update-check"
    private const val CHECK_INTERVAL = 15 * 60_000L
    private val online = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
    private val checkLock = Any()

    enum class Status { AVAILABLE, DOWNLOADING, DOWNLOADED, FAILED }
    data class Download(val status: Status, val percent: Int? = null)

    fun preferences(context: Context): SharedPreferences =
        context.getSharedPreferences("omnix_app_updates", Context.MODE_PRIVATE)

    fun release(context: Context): AppUpdateRelease? =
        AppUpdateRelease.stored(preferences(context).getString(RELEASE, null))

    fun automatic(context: Context) = preferences(context).getBoolean(AUTOMATIC, false)
    fun checkFailed(context: Context) = preferences(context).getBoolean(CHECK_FAILED, false)

    fun check(context: Context, force: Boolean = false) {
        val prefs = preferences(context)
        val now = System.currentTimeMillis()
        if (now < prefs.getLong(RETRY_AT, 0)) return
        val elapsed = now - prefs.getLong(LAST_CHECK, 0)
        if (!force && elapsed in 0 until CHECK_INTERVAL) return
        val request = OneTimeWorkRequestBuilder<AndroidUpdateWorker>()
            .setConstraints(online).setInputData(workDataOf("force" to force)).build()
        WorkManager.getInstance(context).enqueueUniqueWork(CHECK_WORK, ExistingWorkPolicy.KEEP, request)
    }

    @Synchronized
    fun setAutomatic(context: Context, enabled: Boolean) {
        val prefs = preferences(context)
        prefs.edit().putBoolean(AUTOMATIC, enabled).apply()
        val work = WorkManager.getInstance(context)
        if (enabled) {
            val request = PeriodicWorkRequestBuilder<AndroidUpdateWorker>(4, TimeUnit.HOURS)
                .setConstraints(online).setInputData(workDataOf("periodic" to true)).build()
            work.enqueueUniquePeriodicWork(PERIODIC_WORK, ExistingPeriodicWorkPolicy.KEEP, request)
            check(context, force = true)
        } else {
            work.cancelUniqueWork(PERIODIC_WORK)
            if (prefs.getBoolean(AUTOMATIC_DOWNLOAD, false) && download(context).status == Status.DOWNLOADING) {
                discard(context)
            }
        }
    }

    fun refresh(context: Context, force: Boolean, periodic: Boolean) = synchronized(checkLock) {
        if (periodic && !automatic(context)) return@synchronized
        val prefs = preferences(context)
        val now = System.currentTimeMillis()
        val elapsed = now - prefs.getLong(LAST_CHECK, 0)
        if (now >= prefs.getLong(RETRY_AT, 0) && (force || elapsed !in 0 until CHECK_INTERVAL)) {
            val result = runCatching { AppUpdateRelease.latest() }
            val retryAt = (result.exceptionOrNull() as? UpdateCheckDeferred)?.retryAt ?: 0
            prefs.edit().putBoolean(CHECK_FAILED, result.isFailure)
                .putLong(RETRY_AT, retryAt)
                .putLong(LAST_CHECK, System.currentTimeMillis()).apply()
            if (result.isSuccess) storeRelease(context, result.getOrNull())
        }
        if (automatic(context)) runCatching { startDownload(context, automatic = true) }
        Unit
    }

    @Synchronized
    private fun storeRelease(context: Context, update: AppUpdateRelease?) {
        val prefs = preferences(context)
        val previous = release(context)
        if (update == null || previous?.digest != update.digest || previous?.version != update.version) discard(context)
        prefs.edit().putString(RELEASE, update?.encode()).apply()
    }

    private fun manager(context: Context) = requireNotNull(context.getSystemService(DownloadManager::class.java))

    private fun downloadId(context: Context) = preferences(context).getLong(DOWNLOAD_ID, -1)

    @Synchronized
    fun download(context: Context): Download {
        val id = downloadId(context)
        if (id < 0) return Download(Status.AVAILABLE)
        manager(context).query(DownloadManager.Query().setFilterById(id))?.use { cursor ->
            if (!cursor.moveToFirst()) return Download(Status.FAILED)
            return when (cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))) {
                DownloadManager.STATUS_SUCCESSFUL -> Download(Status.DOWNLOADED)
                DownloadManager.STATUS_FAILED -> Download(Status.FAILED)
                else -> {
                    val total = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES))
                    val received = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR))
                    Download(Status.DOWNLOADING, if (total > 0) (received * 100 / total).toInt().coerceIn(0, 100) else null)
                }
            }
        }
        return Download(Status.FAILED)
    }

    @Synchronized
    fun startDownload(context: Context, automatic: Boolean = false) {
        if (automatic && !automatic(context)) return
        val update = release(context) ?: return
        when (download(context).status) {
            Status.DOWNLOADING, Status.DOWNLOADED -> return
            Status.FAILED -> discard(context)
            Status.AVAILABLE -> Unit
        }
        val file = apkFile(context, update)
        if (file.parentFile?.let { it.isDirectory || it.mkdirs() } != true) {
            throw IOException("Couldn’t prepare the download folder.")
        }
        if (file.exists() && !file.delete()) throw IOException("Couldn’t replace the earlier download.")
        val request = DownloadManager.Request(Uri.parse(update.url))
            .setTitle("Omnix ${update.version}")
            .setDescription("App update")
            .setMimeType("application/vnd.android.package-archive")
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
            .setDestinationInExternalFilesDir(context, Environment.DIRECTORY_DOWNLOADS, "updates/${update.filename}")
        val id = manager(context).enqueue(request)
        if (!preferences(context).edit().putLong(DOWNLOAD_ID, id)
                .putBoolean(AUTOMATIC_DOWNLOAD, automatic).commit()) {
            manager(context).remove(id)
            throw IOException("Couldn’t save the download.")
        }
    }

    @Synchronized
    fun discard(context: Context, expected: AppUpdateRelease? = null) {
        if (expected != null && release(context)?.digest != expected.digest) return
        val id = downloadId(context)
        if (id >= 0) manager(context).remove(id)
        preferences(context).edit().remove(DOWNLOAD_ID).remove(AUTOMATIC_DOWNLOAD).apply()
    }

    fun apkFile(context: Context, update: AppUpdateRelease): File {
        val directory = context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
            ?: throw IOException("Download storage is unavailable.")
        return File(directory, "updates/${update.filename}")
    }
}

@Keep
class AndroidUpdateWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
    override fun doWork(): Result {
        AndroidAppUpdates.refresh(applicationContext, inputData.getBoolean("force", false),
            inputData.getBoolean("periodic", false))
        return Result.success()
    }
}
