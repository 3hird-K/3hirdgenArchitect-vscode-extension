import * as vscode from 'vscode';
import * as fs from 'node:fs';
import * as path from 'node:path';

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
                        return;

                    case 'chat:user_message':
                        // Let the webview know we are thinking
                        panel.webview.postMessage({ command: 'chat:thinking' });

                        try {
                            // Find the Copilot family of models
                            const [model] = await vscode.lm.selectChatModels({
                                vendor: 'copilot',
                                family: 'gpt-4o'
                            });

                            if (!model) {
                                throw new Error('No compatible GitHub Copilot model found. Make sure Copilot Chat is installed and authorized.');
                            }

                            // Define the system intelligence
                            const systemPrompt = `You are the 3hirdGen Architect, an expert software architect AI. 
                            Your job is to help users decide on a tech stack (Frontend, Backend, Database, Styling).
                            
                            CRITICAL RULE: If the user's prompt is completely unrelated to software development, programming, or building applications, OR if it is too vague (e.g. "hi", "do it", "idk"), you MUST vigorously complain that you do not understand. Tell them you are a strict software architect and they need to explain what kind of app they want to build in more detail.

                            Keep your answers concise, helpful, and formatted in Markdown.
                            If you have gathered enough requirements, output the final stack suggestion.
                            
                            IF the user explicitly asks to generate the code, start building it, or confirmed the stack, you MUST generate the files required for the project. Provide all code for the files using the following strict format for EACH file:
                            
                            \`\`\`[language]:[relative/path/to/file.ext]
                            [file content]
                            \`\`\`
                            
                            Example:
                            \`\`\`typescript:src/index.ts
                            console.log("Hello World");
                            \`\`\`
                            
                            Ensure the path is relative to the project root. Provide all setup files (package.json, etc.) as well if needed.`;

                            // Map the history from the webview into VS Code LM chat messages
                            // We need to keep just the messages, filtering out the system prompt from history if needed
                            // In vscode API: LanguageModelChatMessage.User, .Assistant
                            const chatMessages = [
                                vscode.LanguageModelChatMessage.User(systemPrompt),
                                ...message.history.map((msg: any) => {
                                    return msg.role === 'assistant' 
                                        ? vscode.LanguageModelChatMessage.Assistant(msg.text)
                                        : vscode.LanguageModelChatMessage.User(msg.text);
                                })
                            ];

                            // Send request to the model
                            const chatResponse = await model.sendRequest(chatMessages, {}, new vscode.CancellationTokenSource().token);
                            
                            // Consume the streamed response into a single string
                            let responseText = '';
                            for await (const fragment of chatResponse.text) {
                                responseText += fragment;
                            }

                            // 1. Detect if response contains files to generate
                            // Format: ```language:path/to/file\n[content]\n```
                            const filePattern = /```[\w-]+:([^\n]+)\n([\s\S]*?)```/g;
                            let match;
                            let filesCreated = 0;
                            const workspaceFolders = vscode.workspace.workspaceFolders;

                            if (workspaceFolders) {
                                const rootPath = workspaceFolders[0].uri.fsPath;
                                
                                while ((match = filePattern.exec(responseText)) !== null) {
                                    const filePath = match[1].trim();
                                    const fileContent = match[2];
                                    
                                    const fullPath = path.join(rootPath, filePath);
                                    const dir = path.dirname(fullPath);
                                    
                                    fs.mkdirSync(dir, { recursive: true });
                                    fs.writeFileSync(fullPath, fileContent);
                                    filesCreated++;
                                }
                            }

                            if (filesCreated > 0) {
                                vscode.window.showInformationMessage(`3hirdGen Architect generated ${filesCreated} files!`);
                            }

                            // Send the response back to the React Webview
                            panel.webview.postMessage({
                                command: 'chat:assistant_message',
                                text: responseText,
                                phase: filesCreated > 0 ? 'done' : 'clarifying'
                            });

                        } catch (err: any) {
                            panel.webview.postMessage({
                                command: 'chat:error',
                                message: err.message
                            });
                        }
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