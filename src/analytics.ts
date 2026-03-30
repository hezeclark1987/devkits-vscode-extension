import * as vscode from 'vscode';

// 匿名使用统计追踪
// 注意：不收集任何个人信息或代码内容

interface UsageEvent {
  event: string;
  timestamp: string;
  extensionVersion: string;
  vscodeVersion: string;
  platform: string;
}

let extensionContext: vscode.ExtensionContext | undefined;

export function initializeAnalytics(context: vscode.ExtensionContext) {
  extensionContext = context;
}

/**
 * 追踪匿名使用事件
 * 仅记录功能使用情况，不收集任何代码内容或个人信息
 */
export function trackUsage(toolName: string) {
  try {
    const event: UsageEvent = {
      event: toolName,
      timestamp: new Date().toISOString(),
      extensionVersion: vscode.extensions.getExtension('hezeclark.devkits-extension')?.packageJSON.version || 'unknown',
      vscodeVersion: vscode.version,
      platform: process.platform,
    };

    // 存储到 extension state 用于本地统计
    if (extensionContext) {
      const history = extensionContext.globalState.get<UsageEvent[]>('usageHistory', []);
      history.push(event);
      extensionContext.globalState.update('usageHistory', history);
    }

    // 可选：发送到远程分析服务器
    // sendToAnalytics(event);

    console.log(`[DevKits Analytics] Event tracked: ${toolName}`);
  } catch (error) {
    // 分析失败不影响主要功能
    console.error('[DevKits Analytics] Tracking failed:', error);
  }
}

/**
 * 获取使用统计摘要
 */
export function getUsageSummary(): { [key: string]: number } {
  if (!extensionContext) {
    return {};
  }

  const history = extensionContext.globalState.get<UsageEvent[]>('usageHistory', []);
  const summary: { [key: string]: number } = {};

  history.forEach(event => {
    summary[event.event] = (summary[event.event] || 0) + 1;
  });

  return summary;
}

/**
 * 清除使用历史
 */
export async function clearUsageHistory(): Promise<void> {
  if (extensionContext) {
    await extensionContext.globalState.update('usageHistory', []);
    vscode.window.showInformationMessage('DevKits usage history cleared.');
  }
}

/**
 * 发送到远程分析 (可选实现)
 * 需要用户同意才能启用
 */
async function sendToAnalytics(_event: UsageEvent): Promise<void> {
  // TODO: 实现远程分析发送
  // 需要：
  // 1. 用户明确同意
  // 2. 完全匿名化
  // 3. 符合 GDPR/隐私政策
  //
  // const config = vscode.workspace.getConfiguration('devkits');
  // const allowAnalytics = config.get('allowAnonymousAnalytics', false);
  //
  // if (!allowAnalytics) {
  //   return;
  // }
  //
  // try {
  //   await fetch('https://api.aiforeverthing.com/analytics', {
  //     method: 'POST',
  //     headers: { 'Content-Type': 'application/json' },
  //     body: JSON.stringify(event),
  //   });
  // } catch (error) {
  //   // 静默失败
  // }
}
