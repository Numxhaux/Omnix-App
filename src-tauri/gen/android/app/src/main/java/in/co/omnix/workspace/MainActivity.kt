package `in`.co.omnix.workspace

import android.os.Bundle
import android.content.ActivityNotFoundException
import android.net.Uri
import android.view.View
import android.widget.Toast
import androidx.activity.enableEdgeToEdge
import androidx.browser.auth.AuthTabIntent
import androidx.browser.customtabs.CustomTabsClient
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import app.tauri.plugin.Invoke

class MainActivity : TauriActivity() {
    private var pendingSignIn: Invoke? = null
    private val chromeSignIn = AuthTabIntent.registerActivityResultLauncher(this) { result ->
        val request = pendingSignIn ?: return@registerActivityResultLauncher
        pendingSignIn = null
        val callback = result.resultUri
        when {
            result.resultCode == AuthTabIntent.RESULT_OK &&
                callback != null && callback.getQueryParameter("error") == null ->
                request.resolveObject(callback.toString())
            result.resultCode == AuthTabIntent.RESULT_CANCELED -> request.resolve()
            else -> failSignIn(request, "Chrome sign-in could not finish. Try again.")
        }
    }

    fun signInWithChrome(url: Uri, callbackScheme: String, request: Invoke) {
        val chrome = "com.android.chrome"
        if (pendingSignIn != null) {
            request.reject("Chrome sign-in is already open.")
            return
        }
        if (!CustomTabsClient.isAuthTabSupported(this, chrome)) {
            failSignIn(request, "Update Chrome to sign in with Google in Omnix.")
            return
        }

        val tab = AuthTabIntent.Builder().build()
        tab.intent.setPackage(chrome)
        pendingSignIn = request
        try {
            tab.launch(chromeSignIn, url, callbackScheme)
        } catch (_: ActivityNotFoundException) {
            pendingSignIn = null
            failSignIn(request, "Enable Chrome to sign in with Google in Omnix.")
        }
    }

    private fun failSignIn(request: Invoke, message: String) {
        Toast.makeText(this, message, Toast.LENGTH_LONG).show()
        request.reject(message)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)

        val content = findViewById<View>(android.R.id.content)
        ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
            val occupied = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or
                    WindowInsetsCompat.Type.displayCutout() or
                    WindowInsetsCompat.Type.ime()
            )
            view.setPadding(occupied.left, occupied.top, occupied.right, occupied.bottom)
            insets
        }
        ViewCompat.requestApplyInsets(content)
    }
}
