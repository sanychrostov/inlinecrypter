const vscode = require('vscode');
const crypto = require('crypto');
const algorithm = 'aes-256-gcm';
function activate(context) {
	function stringEncrypt(text, password) {
		if (text.length == 0) return '';
		const salt = crypto.randomBytes(16);
		const key = crypto.pbkdf2Sync(Buffer.from(password), salt, 1000, 32, 'sha256');
		const cipher = crypto.createCipheriv(algorithm, key, salt);
		let crypted = cipher.update(text, 'utf8', 'hex');
		return salt.toString('hex') + crypted;
	}
	function stringDecrypt(text, password) {
		if (text.length < 33) return text;
		const salt = Buffer.from(text.slice(0,32), 'hex');
		if (salt.length < 16) return text;
		const key = crypto.pbkdf2Sync(Buffer.from(password), salt, 1000, 32, 'sha256');
		const decipher = crypto.createDecipheriv(algorithm, key, salt);
		let decrypted = decipher.update(text.slice(32), 'hex', 'utf8');
		return decrypted;
	}
	let textEncrypt = vscode.commands.registerCommand( 'inlineCrypter.textEncrypt',
		function () {
			var e = vscode.window.activeTextEditor; if (!e) return;
			vscode.window.showInputBox({ password: true, prompt: vscode.l10n.t('Type encryption password') })
			.then(pass1 => e.edit(function() {
				if (!pass1) return '';
				if (vscode.workspace.getConfiguration().get('inlineCrypter.confirmationProperty')) {
					vscode.window.showInputBox({ password: true, prompt: vscode.l10n.t('Confirm encryption password') })
					.then(pass2 => e.edit(function() {
						if (pass1 != pass2) return;
						let selectArray = e.selections;
						e.edit(edit => {
							for (let i = 0; i < selectArray.length; i++) {
								let text = e.document.getText(selectArray[i]);
								let res = stringEncrypt(text, pass1);
								edit.replace(selectArray[i], res);
							}
						});
					}))
				} else {
					let selectArray = e.selections;
					e.edit(edit => {
						for (let i = 0; i < selectArray.length; i++) {
							let text = e.document.getText(selectArray[i]);
							let res = stringEncrypt(text, pass1);
							edit.replace(selectArray[i], res);
						}
					});
			}
			}));
		}
	);
	let textDecrypt = vscode.commands.registerCommand( 'inlineCrypter.textDecrypt',
		function () {
			var e = vscode.window.activeTextEditor; if (!e) return;
			vscode.window.showInputBox({ password: true, prompt: vscode.l10n.t('Type decryption password') })
			.then(pass => e.edit(function() {
				let selectArray = e.selections;
				e.edit(edit => {
					for (let i = 0; i < selectArray.length; i++) {
						let text = e.document.getText(selectArray[i]);
						let res = stringDecrypt(text, pass);
						edit.replace(selectArray[i], res);
					}
				});
			}));
		}
	);
	context.subscriptions.push(textEncrypt);
	context.subscriptions.push(textDecrypt);
}
function deactivate() {}
module.exports = { activate, deactivate }