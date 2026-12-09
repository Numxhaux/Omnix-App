package app.omux.android;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;

final class TerminalNotifications {
    private static final int LIMIT = 100;

    record Event(String id, String device, String terminal, String title, String detail, long time, boolean read) {}

    private TerminalNotifications() {}

    static String reason(String activity, String action, boolean needsMac) {
        if (needsMac) {
            return "auth".equals(action) ? "Sign-in is needed on your Mac."
                    : "Review this permission request on your Mac.";
        }
        return switch (activity) {
            case "blocked" -> switch (action) {
                case "question" -> "The coding agent is waiting for your answer.";
                case "permission" -> "The coding agent is waiting for permission.";
                case "auth" -> "The coding agent needs you to sign in.";
                default -> "The terminal is waiting for input. Open it to review the prompt.";
            };
            case "done" -> "The task finished. Open the terminal to review its output.";
            case "error" -> "The task reported an error. Open the terminal to see what failed.";
            default -> null;
        };
    }

    static Event fromTerminal(String device, TerminalClient.Terminal terminal) {
        if (!terminal.inInbox() || terminal.attentionId().isEmpty()) return null;
        String reason = reason(terminal.activity(), terminal.codexAction(), terminal.requiresMacReview());
        String title = terminal.title().trim();
        if (title.codePointCount(0, title.length()) > 96) {
            title = title.substring(0, title.offsetByCodePoints(0, 95)) + "…";
        }
        return new Event(terminal.attentionId(), device, terminal.id(), title, reason, System.currentTimeMillis(), false);
    }

    static synchronized boolean remember(Context context, String owner, List<Event> incoming) {
        if (owner == null || owner.isEmpty() || incoming.isEmpty()) return false;
        var events = load(context, owner);
        boolean changed = false;
        for (Event item : incoming) {
            if (item == null || item.detail() == null) continue;
            Event prior = events.get(item.id());
            if (prior != null && (item.title().isEmpty() || item.title().equals(prior.title())
                    && item.detail().equals(prior.detail()) && item.device().equalsIgnoreCase(prior.device()))) continue;
            Event saved = prior == null ? item : new Event(item.id(), item.device(), item.terminal(), item.title(),
                    item.detail(), prior.time(), prior.read());
            events.put(item.id(), saved);
            changed = true;
        }
        if (changed) save(context, owner, events);
        return changed;
    }

    static synchronized List<Event> history(Context context, String owner) {
        if (owner == null || owner.isEmpty()) return List.of();
        return load(context, owner).values().stream()
                .sorted(java.util.Comparator.comparingLong(Event::time).reversed()).collect(java.util.stream.Collectors.toList());
    }

    static synchronized void markRead(Context context, String owner, String id) {
        if (owner == null || owner.isEmpty()) return;
        var events = load(context, owner);
        boolean changed = false;
        for (Event item : events.values()) {
            if (!item.read() && (id == null || id.equals(item.id()))) {
                events.put(item.id(), new Event(item.id(), item.device(), item.terminal(), item.title(),
                        item.detail(), item.time(), true));
                changed = true;
            }
        }
        if (changed) save(context, owner, events);
    }

    private static LinkedHashMap<String, Event> load(Context context, String owner) {
        var events = new LinkedHashMap<String, Event>();
        try {
            JSONArray stored = new JSONArray(preferences(context).getString(key(owner), "[]"));
            for (int index = 0; index < stored.length(); index++) {
                JSONObject value = stored.getJSONObject(index);
                Event event = new Event(value.getString("id"), value.getString("device"), value.getString("terminal"),
                        value.getString("title"), value.getString("detail"), value.getLong("time"), value.getBoolean("read"));
                events.put(event.id(), event);
            }
        } catch (JSONException ignored) {
            events.clear();
        }
        return events;
    }

    private static void save(Context context, String owner, LinkedHashMap<String, Event> events) {
        while (events.size() > LIMIT) events.remove(events.keySet().iterator().next());
        JSONArray output = new JSONArray();
        try {
            for (Event item : events.values()) {
                output.put(new JSONObject().put("id", item.id()).put("device", item.device())
                        .put("terminal", item.terminal()).put("title", item.title()).put("detail", item.detail())
                        .put("time", item.time()).put("read", item.read()));
            }
        } catch (JSONException ignored) {
            return;
        }
        preferences(context).edit().putString(key(owner), output.toString()).apply();
    }

    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences("omux-terminal-notifications", Context.MODE_PRIVATE);
    }

    private static String key(String owner) {
        return owner.toLowerCase(Locale.ROOT);
    }
}
