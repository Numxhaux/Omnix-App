package `in`.co.omnix.workspace

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class AppUpdateReleaseTest {
    private val version = "999999999.0.0"
    private val asset = if (BuildConfig.DEBUG) "omnix-android-debug.apk" else "omnix-android.apk"
    private val download = "https://github.com/${BuildConfig.UPDATE_REPOSITORY}/releases/download/v$version/$asset"
    private val digest = "a".repeat(64)

    private fun release(
        assetName: String = asset,
        url: String = download,
        hash: String = "sha256:$digest",
        prerelease: Boolean = false,
    ) = JSONObject().put("tag_name", "v$version").put("draft", false)
        .put("prerelease", prerelease).put("body", "Release notes")
        .put("assets", JSONArray().put(JSONObject().put("name", assetName).put("state", "uploaded")
            .put("browser_download_url", url).put("digest", hash).put("size", 4096)))

    @Test
    fun acceptsTheSignedArtifactForThisBuildVariant() {
        val update = requireNotNull(AppUpdateRelease.fromRelease(release()))
        assertEquals(version, update.version)
        assertEquals(download, update.url)
        assertEquals("Release notes", update.notes)
        assertEquals(update, AppUpdateRelease.stored(update.encode()))
    }

    @Test
    fun rejectsOtherVariantsUnpublishedReleasesAndUntrustedAssets() {
        val other = if (BuildConfig.DEBUG) "omnix-android.apk" else "omnix-android-debug.apk"
        assertNull(AppUpdateRelease.fromRelease(release(assetName = other)))
        assertNull(AppUpdateRelease.fromRelease(release(prerelease = true)))
        assertNull(AppUpdateRelease.fromRelease(release().put("draft", true)))
        assertNull(AppUpdateRelease.fromRelease(release(url = "https://example.com/$asset")))
        assertNull(AppUpdateRelease.fromRelease(release(hash = "")))
    }

    @Test
    fun comparesVersionComponentsNumerically() {
        assertTrue(AppUpdateRelease.isNewer("0.1.10", "0.1.9"))
        assertTrue(AppUpdateRelease.isNewer("0.1.4", "0.1.4-beta.1"))
        assertFalse(AppUpdateRelease.isNewer("0.1.3", "0.1.4"))
        assertFalse(AppUpdateRelease.isNewer("0.1.4", "0.1.4+preview"))
        assertFalse(AppUpdateRelease.isNewer("0.2.0-beta.1", "0.1.4"))
    }

    @Test
    fun automaticDownloadsRequireOptInAndKeepThePreference() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val previous = AndroidAppUpdates.automatic(context)
        try {
            AndroidAppUpdates.setAutomatic(context, false)
            assertFalse(AndroidAppUpdates.automatic(context))
            AndroidAppUpdates.setAutomatic(context, true)
            assertTrue(AndroidAppUpdates.automatic(context))
        } finally {
            AndroidAppUpdates.setAutomatic(context, previous)
        }
    }
}
