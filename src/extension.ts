import * as vscode from 'vscode';
import * as fs from 'node:fs';

export function activate(context: vscode.ExtensionContext) {
    console.log('3hirdGen is active!');

    let disposable = vscode.commands.registerCommand('3hirdgen.start', () => {
        // 1. Create the Webview Panel
        const panel = vscode.window.createWebviewPanel(
            '3hirdGenArchitect',
            '3hirdGen: AI Architect',
            vscode.ViewColumn.One,
            {
                enableScripts: true,
                // Restrict the webview to only load resources from our webview-ui/build directory
                localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'webview-ui', 'dist')]
            }
        );

        // 2. Inject the React Build into the Panel
        panel.webview.html = getWebviewContent(panel.webview, context.extensionUri);

        // 3. Listen for messages coming from the React App
        panel.webview.onDidReceiveMessage(
            async (message) => {
                switch (message.command) {
                    case 'generate':
                        vscode.window.showInformationMessage(`Received stack: ${message.stack}`);
                        // AI API call and file generation logic goes here later!
                        return;
                }
            },
            undefined,
            context.subscriptions
        );
    });

    context.subscriptions.push(disposable);
}

// Helper function to read the React build and format it for VS Code
function getWebviewContent(webview: vscode.Webview, extensionUri: vscode.Uri) {
    // Point to the Vite 'dist' output
    const buildPath = vscode.Uri.joinPath(extensionUri, 'webview-ui', 'dist');
    const indexPath = vscode.Uri.joinPath(buildPath, 'index.html');

    let html = fs.readFileSync(indexPath.fsPath, 'utf8');
    const assetUri = webview.asWebviewUri(vscode.Uri.joinPath(buildPath, 'assets'));

    html = html.replace(/(href|src)="[.\/]*assets\//g, `$1="${assetUri}/`);

    return html;
}

export function deactivate() {}