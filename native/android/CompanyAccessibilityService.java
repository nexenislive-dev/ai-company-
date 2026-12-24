package com.nexenislive.aicompanyultimate;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.graphics.Rect;
import android.os.Bundle;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public final class CompanyAccessibilityService extends AccessibilityService {
  private static volatile CompanyAccessibilityService instance;
  @Override protected void onServiceConnected() {
    super.onServiceConnected();
    instance = this;
    AccessibilityServiceInfo info = getServiceInfo();
    if (info != null) {
      info.eventTypes = AccessibilityEvent.TYPES_ALL_MASK;
      info.feedbackType = AccessibilityServiceInfo.FEEDBACK_GENERIC;
      info.notificationTimeout = 100;
      info.flags |= AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS | AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS;
      setServiceInfo(info);
    }
  }
  @Override public void onAccessibilityEvent(AccessibilityEvent event) {}
  @Override public void onInterrupt() {}
  @Override public void onDestroy() { if (instance == this) instance = null; super.onDestroy(); }
  public static boolean isConnected() { return instance != null; }

  public static String describeCurrentUi() {
    CompanyAccessibilityService service = instance;
    if (service == null) return "Accessibility service is not enabled. The owner must enable AI Company in Android Accessibility settings.";
    AccessibilityNodeInfo root = service.getRootInActiveWindow();
    if (root == null) return "No active app window is available.";
    StringBuilder out = new StringBuilder();
    out.append("Foreground package: ").append(root.getPackageName()).append("\n");
    appendNodes(root, out, 0, new int[]{0});
    return out.toString();
  }

  private static void appendNodes(AccessibilityNodeInfo node, StringBuilder out, int depth, int[] countRef) {
    if (node == null || depth > 18 || countRef[0] >= 160) return;
    boolean password = node.isPassword();
    CharSequence text = password ? null : node.getText();
    CharSequence desc = password ? null : node.getContentDescription();
    boolean editable = node.isEditable();
    if ((text != null && text.length() > 0) || (desc != null && desc.length() > 0) || editable) {
      Rect bounds = new Rect(); node.getBoundsInScreen(bounds);
      out.append("- ").append(text != null ? text : "");
      if (desc != null && desc.length() > 0) out.append(" [").append(desc).append("]");
      out.append(" | class=").append(node.getClassName());
      out.append(" | id=").append(node.getViewIdResourceName());
      out.append(" | clickable=").append(node.isClickable());
      out.append(" | editable=").append(editable);
      out.append(" | password=").append(password);
      out.append(" | bounds=").append(bounds.flattenToString()).append("\n");
      countRef[0]++;
    }
    for (int i=0;i<node.getChildCount() && countRef[0]<160;i++) appendNodes(node.getChild(i),out,depth+1,countRef);
  }

  public static boolean clickText(String target) {
    CompanyAccessibilityService service = instance;
    if (service == null || target == null || target.trim().isEmpty()) return false;
    String normalized = target.trim().toLowerCase(Locale.ROOT);
    if (normalized.matches(".*\\b(pay|purchase|buy|send|transfer|delete|remove|submit|confirm|allow|deny|install|uninstall|logout|sign out|place order|subscribe)\\b.*")) return false;
    AccessibilityNodeInfo root = service.getRootInActiveWindow();
    if (root == null) return false;
    List<AccessibilityNodeInfo> matches = root.findAccessibilityNodeInfosByText(target);
    if (matches == null) return false;
    for (AccessibilityNodeInfo node : matches) {
      AccessibilityNodeInfo current = node;
      while (current != null) {
        if (current.isEnabled() && current.isVisibleToUser() && current.isClickable()) return current.performAction(AccessibilityNodeInfo.ACTION_CLICK);
        current = current.getParent();
      }
    }
    return false;
  }

  public static boolean typeIntoFocusedField(String value) {
    CompanyAccessibilityService service = instance;
    if (service == null || value == null || value.length() > 4000) return false;
    AccessibilityNodeInfo root = service.getRootInActiveWindow();
    if (root == null) return false;
    AccessibilityNodeInfo focused = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
    if (focused == null || !focused.isEditable() || focused.isPassword() || !focused.isEnabled()) return false;
    Bundle args = new Bundle();
    args.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, value);
    return focused.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args);
  }

  public static boolean press(String action) {
    CompanyAccessibilityService service = instance;
    if (service == null) return false;
    switch (String.valueOf(action).toLowerCase(Locale.ROOT)) {
      case "back": return service.performGlobalAction(GLOBAL_ACTION_BACK);
      case "home": return service.performGlobalAction(GLOBAL_ACTION_HOME);
      case "recents": return service.performGlobalAction(GLOBAL_ACTION_RECENTS);
      case "notifications": return service.performGlobalAction(GLOBAL_ACTION_NOTIFICATIONS);
      case "quick_settings": return service.performGlobalAction(GLOBAL_ACTION_QUICK_SETTINGS);
      default: return false;
    }
  }
}
