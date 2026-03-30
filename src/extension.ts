import * as vscode from 'vscode';
import { DevKitsProvider } from './sidebarProvider';
import { trackUsage } from './analytics';

// 工具函数
function showOutputPanel(message: string, title: string = 'DevKits Result') {
  const outputChannel = vscode.window.createOutputChannel(title);
  outputChannel.appendLine(message);
  outputChannel.show();
  return outputChannel;
}

async function showInputBox(prompt: string, value?: string): Promise<string | undefined> {
  return await vscode.window.showInputBox({
    prompt,
    value,
    ignoreFocusOut: true,
  });
}

async function showQuickPick(items: string[], placeHolder: string): Promise<string | undefined> {
  return await vscode.window.showQuickPick(items, { placeHolder });
}

// JSON 格式化处理
async function formatJSON(editor: vscode.TextEditor) {
  const selection = editor.selection;
  const text = selection.isEmpty
    ? editor.document.getText()
    : editor.document.getText(selection);

  try {
    const parsed = JSON.parse(text);
    const formatted = JSON.stringify(parsed, null, 2);

    if (selection.isEmpty) {
      const firstLine = new vscode.Position(0, 0);
      const lastLine = new vscode.Position(editor.document.lineCount - 1, editor.document.lineAt(editor.document.lineCount - 1).text.length);
      const fullRange = new vscode.Range(firstLine, lastLine);

      await editor.edit(editBuilder => {
        editBuilder.replace(fullRange, formatted);
      });
    } else {
      await editor.edit(editBuilder => {
        editBuilder.replace(selection, formatted);
      });
    }

    trackUsage('formatJSON');
    vscode.window.showInformationMessage('JSON formatted successfully!');
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Invalid JSON format';
    vscode.window.showErrorMessage(`Invalid JSON: ${errorMessage}`);

    // 显示详细错误信息
    const detailedOutput = showOutputPanel(`Error: ${errorMessage}\n\nInput:\n${text}`, 'DevKits - JSON Format Error');
    setTimeout(() => detailedOutput.dispose(), 10000);
  }
}

// Base64 编码
async function base64Encode(editor: vscode.TextEditor) {
  const selection = editor.selection;
  const text = selection.isEmpty
    ? await showInputBox('Enter text to encode to Base64:')
    : editor.document.getText(selection);

  if (!text) return;

  try {
    const encoded = Buffer.from(text, 'utf-8').toString('base64');

    if (selection.isEmpty) {
      showOutputPanel(`Base64 Encoded:\n${encoded}`, 'DevKits - Base64 Encode');
    } else {
      await editor.edit(editBuilder => {
        editBuilder.replace(selection, encoded);
      });
    }

    trackUsage('base64Encode');
    vscode.window.showInformationMessage('Base64 encoded successfully!');
  } catch (error) {
    vscode.window.showErrorMessage('Failed to encode to Base64');
  }
}

// Base64 解码
async function base64Decode(editor: vscode.TextEditor) {
  const selection = editor.selection;
  const text = selection.isEmpty
    ? await showInputBox('Enter Base64 text to decode:')
    : editor.document.getText(selection);

  if (!text) return;

  try {
    const decoded = Buffer.from(text, 'base64').toString('utf-8');

    if (selection.isEmpty) {
      showOutputPanel(`Base64 Decoded:\n${decoded}`, 'DevKits - Base64 Decode');
    } else {
      await editor.edit(editBuilder => {
        editBuilder.replace(selection, decoded);
      });
    }

    trackUsage('base64Decode');
    vscode.window.showInformationMessage('Base64 decoded successfully!');
  } catch (error) {
    vscode.window.showErrorMessage('Invalid Base64 format');
  }
}

// JWT 解码
async function jwtDecode(editor: vscode.TextEditor) {
  const selection = editor.selection;
  const text = selection.isEmpty
    ? await showInputBox('Enter JWT token to decode:')
    : editor.document.getText(selection);

  if (!text) return;

  try {
    const parts = text.trim().split('.');
    if (parts.length !== 3) {
      throw new Error('Invalid JWT format: expected 3 parts separated by dots');
    }

    const [header, payload] = parts;
    const headerJson = JSON.parse(Buffer.from(header, 'base64').toString('utf-8'));
    const payloadJson = JSON.parse(Buffer.from(payload, 'base64').toString('utf-8'));

    const output = `=== JWT Header ===\n${JSON.stringify(headerJson, null, 2)}\n\n=== JWT Payload ===\n${JSON.stringify(payloadJson, null, 2)}`;

    showOutputPanel(output, 'DevKits - JWT Decoded');
    trackUsage('jwtDecode');
    vscode.window.showInformationMessage('JWT decoded successfully!');
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Invalid JWT format';
    vscode.window.showErrorMessage(`Invalid JWT: ${errorMessage}`);
  }
}

// UUID 生成
async function uuidGenerate() {
  const uuid = crypto.randomUUID();

  const action = await showQuickPick(
    ['Copy to Clipboard', 'Insert at Cursor', 'Show in Output'],
    'What would you like to do with the UUID?'
  );

  if (action === 'Copy to Clipboard') {
    await vscode.env.clipboard.writeText(uuid);
    vscode.window.showInformationMessage(`UUID generated and copied: ${uuid}`);
  } else if (action === 'Insert at Cursor') {
    const editor = vscode.window.activeTextEditor;
    if (editor) {
      await editor.edit(editBuilder => {
        editBuilder.insert(editor.selection.active, uuid);
      });
    }
  } else {
    showOutputPanel(`Generated UUID:\n${uuid}`, 'DevKits - UUID Generated');
  }

  trackUsage('uuidGenerate');
}

// 正则测试
async function regexTest() {
  const pattern = await showInputBox('Enter regular expression pattern:', '^[a-zA-Z]+$');
  if (!pattern) return;

  const testString = await showInputBox('Enter string to test:', 'Hello World');
  if (!testString) return;

  try {
    const flags = await showQuickPick(['', 'i', 'g', 'gi', 'm', 'mi', 'gm', 'gmi'], 'Select flags (optional):');
    const regex = new RegExp(pattern, flags || '');

    const matches = testString.match(regex);
    const globalMatches = flags?.includes('g') ? [...testString.matchAll(regex)] : null;

    let output = `=== Pattern ===\n/${pattern}/${flags || ''}\n\n=== Test String ===\n${testString}\n\n`;

    if (globalMatches && globalMatches.length > 0) {
      output += `=== Global Matches (${globalMatches.length}) ===\n`;
      globalMatches.forEach((match, i) => {
        output += `${i + 1}. "${match[0]}" at index ${match.index}\n`;
      });
    } else if (matches) {
      output += `=== Match Result ===\nMatched: "${matches[0]}"\n`;
      if (matches.groups) {
        output += `\nCapture Groups:\n${JSON.stringify(matches.groups, null, 2)}\n`;
      }
    } else {
      output += '=== Result ===\nNo match found';
    }

    showOutputPanel(output, 'DevKits - Regex Test');
    trackUsage('regexTest');
    vscode.window.showInformationMessage('Regular expression test completed!');
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Invalid regular expression';
    vscode.window.showErrorMessage(`Invalid Regex: ${errorMessage}`);
  }
}

// 命令处理器映射
const commandHandlers: { [key: string]: (...args: any[]) => any } = {
  'devkitsExtension.formatJSON': async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showErrorMessage('No active text editor');
      return;
    }
    await formatJSON(editor);
  },
  'devkitsExtension.base64Encode': async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showErrorMessage('No active text editor');
      return;
    }
    await base64Encode(editor);
  },
  'devkitsExtension.base64Decode': async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showErrorMessage('No active text editor');
      return;
    }
    await base64Decode(editor);
  },
  'devkitsExtension.jwtDecode': async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showErrorMessage('No active text editor');
      return;
    }
    await jwtDecode(editor);
  },
  'devkitsExtension.uuidGenerate': uuidGenerate,
  'devkitsExtension.regexTest': regexTest,
  'devkitsExtension.openFullTools': () => {
    vscode.commands.executeCommand('devkitsSidebar.focus');
    trackUsage('openFullTools');
  }
};

// 扩展激活
export function activate(context: vscode.ExtensionContext) {
  console.log('DevKits extension is now active');

  // 注册侧边栏 Provider
  const sidebarProvider = new DevKitsProvider(context.extensionUri);
  vscode.window.registerWebviewViewProvider('devkitsSidebar', sidebarProvider);

  // 注册所有命令
  Object.entries(commandHandlers).forEach(([command, handler]) => {
    context.subscriptions.push(
      vscode.commands.registerCommand(command, handler)
    );
  });

  // 记录扩展激活
  trackUsage('extensionActivated');
}

// 扩展停用
export function deactivate() {
  console.log('DevKits extension is now deactivated');
}
