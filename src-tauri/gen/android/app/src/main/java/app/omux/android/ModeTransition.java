package app.omux.android;

import android.animation.ValueAnimator;
import android.app.Activity;
import android.os.Build;
import android.view.Gravity;
import android.view.View;
import android.view.animation.PathInterpolator;
import android.widget.FrameLayout;
import android.widget.ImageView;
import in.co.omnix.workspace.R;

/** Reveals the selected mode with its existing brand mark. */
public final class ModeTransition {
    private ModeTransition() {}

    public static void show(Activity activity, boolean omux, boolean dark) {
        if (Build.VERSION.SDK_INT >= 26 && !ValueAnimator.areAnimatorsEnabled()) return;
        if (!(activity.getWindow().getDecorView() instanceof FrameLayout decor)) return;

        int foreground = dark ? 0xffe4edf5 : 0xff172333;
        FrameLayout overlay = new FrameLayout(activity);
        overlay.setBackgroundColor(dark ? 0xff1d2735 : 0xffffffff);
        overlay.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);

        ImageView logo = new ImageView(activity);
        logo.setImageResource(omux ? R.drawable.ic_omux_mark : R.mipmap.ic_launcher_round);
        if (omux) logo.setColorFilter(foreground);
        logo.setScaleType(ImageView.ScaleType.FIT_CENTER);
        logo.setScaleX(0.94f);
        logo.setScaleY(0.94f);
        int size = Math.round(72 * activity.getResources().getDisplayMetrics().density);
        overlay.addView(logo, new FrameLayout.LayoutParams(size, size, Gravity.CENTER));
        decor.addView(overlay, new FrameLayout.LayoutParams(-1, -1));

        PathInterpolator easeOut = new PathInterpolator(0.23f, 1f, 0.32f, 1f);
        overlay.postOnAnimation(() -> {
            logo.animate().scaleX(1f).scaleY(1f).setInterpolator(easeOut).setDuration(240).start();
            overlay.animate().alpha(0f).setInterpolator(easeOut).setStartDelay(80).setDuration(160)
                    .withEndAction(() -> decor.removeView(overlay)).start();
        });
    }
}
