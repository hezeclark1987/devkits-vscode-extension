import * as vscode from 'vscode';

export class DevKitsProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'devkitsSidebar';

  private _view?: vscode.WebviewView;

  constructor(private readonly _extensionUri: vscode.Uri) {}

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ) {
    this._view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri],
    };

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

    // 处理来自 webview 的消息
    webviewView.webview.onDidReceiveMessage(async (message) => {
      switch (message.type) {
        case 'openExternal':
          vscode.env.openExternal(vscode.Uri.parse(message.url));
          break;
        case 'runTool':
          // 处理工具运行请求
          vscode.commands.executeCommand(`devkitsExtension.${message.tool}`);
          break;
      }
    });
  }

  private _getHtmlForWebview(webview: vscode.Webview) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>DevKits Tools</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: var(--vscode-font-family);
      font-size: var(--vscode-font-size);
      color: var(--vscode-foreground);
      background-color: var(--vscode-sideBar-background);
      padding: 16px;
      line-height: 1.5;
    }
    h1 {
      font-size: 18px;
      font-weight: 600;
      margin-bottom: 8px;
      color: var(--vscode-activityBar-foreground);
    }
    .subtitle {
      font-size: 12px;
      color: var(--vscode-descriptionForeground);
      margin-bottom: 16px;
    }
    .tool-section {
      margin-bottom: 20px;
    }
    .tool-section h2 {
      font-size: 14px;
      font-weight: 600;
      margin-bottom: 8px;
      color: var(--vscode-sideBarSectionHeader-foreground);
    }
    .tool-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .tool-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      background-color: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 13px;
      transition: background-color 0.2s;
    }
    .tool-btn:hover {
      background-color: var(--vscode-button-hoverBackground);
    }
    .tool-btn .icon {
      font-size: 16px;
      width: 20px;
      text-align: center;
    }
    .tool-btn.secondary {
      background-color: var(--vscode-button-secondaryBackground);
      color: var(--vscode-button-secondaryForeground);
    }
    .tool-btn.secondary:hover {
      background-color: var(--vscode-button-secondaryHoverBackground);
    }
    .quick-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-top: 12px;
    }
    .quick-action-btn {
      padding: 6px 10px;
      background-color: var(--vscode-activityBar-background);
      border: 1px solid var(--vscode-widget-border);
      border-radius: 4px;
      color: var(--vscode-foreground);
      font-size: 12px;
      cursor: pointer;
      text-align: center;
    }
    .quick-action-btn:hover {
      background-color: var(--vscode-list-hoverBackground);
    }
    .divider {
      height: 1px;
      background-color: var(--vscode-widget-border);
      margin: 16px 0;
    }
    .footer {
      margin-top: 20px;
      padding-top: 12px;
      border-top: 1px solid var(--vscode-widget-border);
      font-size: 11px;
      color: var(--vscode-descriptionForeground);
      text-align: center;
    }
    .footer a {
      color: var(--vscode-textLink-foreground);
      text-decoration: none;
    }
    .footer a:hover {
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <h1>🛠️ DevKits</h1>
  <p class="subtitle">13+ Free Developer Tools</p>

  <div class="tool-section">
    <h2>Quick Tools</h2>
    <div class="tool-list">
      <button class="tool-btn" data-command="formatJSON">
        <span class="icon">{}</span>
        <span>Format JSON</span>
      </button>
      <button class="tool-btn" data-command="base64Encode">
        <span class="icon">📦</span>
        <span>Base64 Encode</span>
      </button>
      <button class="tool-btn" data-command="base64Decode">
        <span class="icon">📤</span>
        <span>Base64 Decode</span>
      </button>
      <button class="tool-btn" data-command="jwtDecode">
        <span class="icon">🔑</span>
        <span>JWT Decode</span>
      </button>
      <button class="tool-btn" data-command="uuidGenerate">
        <span class="icon">🆔</span>
        <span>Generate UUID</span>
      </button>
      <button class="tool-btn" data-command="regexTest">
        <span class="icon">.*</span>
        <span>Test Regex</span>
      </button>
    </div>
  </div>

  <div class="divider"></div>

  <div class="tool-section">
    <h2>More Tools</h2>
    <div class="quick-actions">
      <button class="quick-action-btn" data-action="url-encode">URL Encode</button>
      <button class="quick-action-btn" data-action="url-decode">URL Decode</button>
      <button class="quick-action-btn" data-action="hash-gen">Hash Generator</button>
      <button class="quick-action-btn" data-action="markdown">Markdown → HTML</button>
      <button class="quick-action-btn" data-action="diff-check">Diff Check</button>
      <button class="quick-action-btn" data-action="cron-parse">Cron Parser</button>
    </div>
  </div>

  <div class="divider"></div>

  <div class="tool-section">
    <button class="tool-btn secondary" id="openFullBtn" style="width: 100%;">
      <span class="icon">🌐</span>
      <span>Open Full Website</span>
    </button>
  </div>

  <div class="footer">
    <a href="https://aiforeverthing.com" id="websiteLink">aiforeverthing.com</a>
    <p style="margin-top: 4px;">100% Free • No Login Required</p>
  </div>

  <script>
    const vscode = acquireVsCodeApi();

    // 工具按钮点击
    document.querySelectorAll('.tool-btn[data-command]').forEach(btn => {
      btn.addEventListener('click', () => {
        vscode.postMessage({
          type: 'runTool',
          tool: btn.dataset.command
        });
      });
    });

    // 更多工具按钮
    document.querySelectorAll('.quick-action-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        vscode.postMessage({
          type: 'info',
          message: 'Open full website for advanced tools'
        });
        document.getElementById('openFullBtn').click();
      });
    });

    // 打开完整网站
    document.getElementById('openFullBtn').addEventListener('click', () => {
      vscode.postMessage({
        type: 'openExternal',
        url: 'https://aiforeverthing.com'
      });
    });

    document.getElementById('websiteLink').addEventListener('click', (e) => {
      e.preventDefault();
      vscode.postMessage({
        type: 'openExternal',
        url: 'https://aiforeverthing.com'
      });
    });
  </script>
</body>
</html>`;
  }
}
