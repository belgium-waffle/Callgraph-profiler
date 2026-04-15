import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
    let disposable = vscode.commands.registerCommand('callgraph-profiler.showGraph', () => {
        
        const panel = vscode.window.createWebviewPanel(
            'callGraph', 
            'Interactive Call Graph', 
            vscode.ViewColumn.Two, 
            { enableScripts: true } 
        );

        panel.webview.html = getWebviewContent();

        // THIS IS NEW: Listen for messages from the graph!
        panel.webview.onDidReceiveMessage(
            async message => {
                switch (message.command) {
                    case 'openFile':
                        try {
                            // 1. Get the file path from the node
                            const uri = vscode.Uri.file(message.file);
                            
                            // 2. Open the file in the editor (ViewColumn.One puts it on the left)
                            const doc = await vscode.workspace.openTextDocument(uri);
                            const editor = await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
                            
                            // 3. Jump to the line number (VS Code uses 0-indexed lines, so line 3 is index 2)
                            const line = message.line > 0 ? message.line - 1 : 0;
                            const position = new vscode.Position(line, 0);
                            
                            // Move the cursor and scroll the window
                            editor.selection = new vscode.Selection(position, position);
                            editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenter);
                            
                        } catch (error) {
                            vscode.window.showErrorMessage(`Could not open file: ${message.file}`);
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

function getWebviewContent() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/cytoscape/3.26.0/cytoscape.min.js"></script>
    <style>
        body { margin: 0; padding: 0; overflow: hidden; background-color: #1e1e1e; }
        #cy { width: 100vw; height: 100vh; display: block; }
    </style>
</head>
<body>
    <div id="cy"></div>
    <script>
        // THIS IS NEW: Get access to the VS Code API inside the webview
        const vscode = acquireVsCodeApi();

        var cy = cytoscape({
            container: document.getElementById('cy'),
            elements: [
                // THIS IS NEW: We added the 'file' and 'line' data to each node!
                // REPLACE THIS PATH WITH YOUR ACTUAL PATH
                { data: { id: 'main', label: 'main()', file: 'C:\\\\Users\\\\armnm\\\\Downloads\\\\hci\\\\test.cpp', line: 11 } },
                { data: { id: 'init', label: 'init_system()', file: 'C:\\\\Users\\\\armnm\\\\Downloads\\\\hci\\\\test.cpp', line: 3 } },
                { data: { id: 'calc', label: 'calculate_load()', file: 'C:\\\\Users\\\\armnm\\\\Downloads\\\\hci\\\\test.cpp', line: 7 } },
                
                { data: { id: 'e1', source: 'main', target: 'init' } },
                { data: { id: 'e2', source: 'main', target: 'calc' } }
            ],
            style: [
                {
                    selector: 'node',
                    style: {
                        'background-color': '#007acc',
                        'label': 'data(label)',
                        'color': '#fff',
                        'text-valign': 'center',
                        'text-halign': 'center',
                        'shape': 'round-rectangle',
                        'width': '120px',
                        'height': '40px'
                    }
                },
                {
                    selector: 'edge',
                    style: {
                        'width': 3,
                        'line-color': '#ccc',
                        'target-arrow-color': '#ccc',
                        'target-arrow-shape': 'triangle',
                        'curve-style': 'bezier'
                    }
                }
            ],
            layout: { name: 'grid', rows: 2 }
        });

        // THIS IS NEW: When a node is clicked, send its data to VS Code
        cy.on('tap', 'node', function(evt){
            var node = evt.target;
            vscode.postMessage({
                command: 'openFile',
                file: node.data('file'),
                line: node.data('line')
            });
        });
    </script>
</body>
</html>`;
}

export function deactivate() {}