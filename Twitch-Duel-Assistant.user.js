// ==UserScript==
// @name         Twitch Duel Assistant
// @namespace    twitch-duel-assistant
// @version      3.1.6
// @description  A Twitch duel challenge and Rare Hunter assistant
// @match        https://www.twitch.tv/*
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @updateURL    https://raw.githubusercontent.com/ENEMY345/Twitch-Duel-Assistant/main/Twitch-Duel-Assistant.user.js
// @downloadURL  https://raw.githubusercontent.com/ENEMY345/Twitch-Duel-Assistant/main/Twitch-Duel-Assistant.user.js
// ==/UserScript==

(() => {
    'use strict';
    console.log('[Duel Assistant] ¡EL SCRIPT SE ESTÁ EJECUTANDO!');

    // ==========================================
    // CONFIGURACIÓN
    // ==========================================

    let savedUsername = GM_getValue('username', '');

    // Solicitar username en la primera instalación.
    if (!savedUsername || !savedUsername.trim()) {
        const enteredUsername = prompt(
            '¡Bienvenido a Twitch Duel Assistant!\n\nIntroduce tu nombre de usuario de Twitch (sin @):'
        );

        if (!enteredUsername || !enteredUsername.trim()) {
            alert(
                'Necesitas configurar tu username para utilizar Twitch Duel Assistant.'
            );
            return;
        }

        savedUsername = enteredUsername.trim().replace(/^@/, '');
        GM_setValue('username', savedUsername);
    }

    const CONFIG = {
        username: savedUsername,
        hideDuelMessages: true,
        hideCommands: true,
        challengeDuration: 15,
        rareHunterDuration: 30
    };

    console.log('[Duel Assistant] Tu username guardado es:', CONFIG.username);

    const hiddenCommands = [
        '!sobre',
        '!coleccion',
        '!vender',
        '!comprar',
        '!deck',
        '!aceptar',
        '!perfil',
        '!tienda',
        '!usar',
        '!top3'
    ];

    // ==========================================
    // ESTADO DE LOS PANELES
    // ==========================================

    let active = false;
    let deadline = 0;
    let timer = null;
    let panel = null;

    let rareActive = false;
    let rareDeadline = 0;
    let rareTimer = null;
    let rarePanel = null;

    const processed = new WeakSet();
    const processedRewards = new WeakSet();

    // ==========================================
    // REGEX
    // ==========================================

    const challengeRegex = new RegExp(
        'reta a todo el chat|pele(a|á) el primero en\\s*!aceptar|' +
        '(?:^|\\s)(?:cheer5\\s+)?!duelo\\s+(?:todos|@?' +
        CONFIG.username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') +
        ')(?:\\s|$)',
        'i'
    );

    const acceptRegex = /^\s*!aceptar\s*$/i;

    const rareHunterRegex =
        /Llegó el Rare Hunter con\s*✨\s*(.+?)\s*\(([^)]+)\)[.!¡]?\s*!duel/i;

    const redeemRegex =
        /retar a duelo.*canjeado/i;

    const duelRewardRegex =
        /retar a duelo\s+canjeado/i;

    const commandRegex = new RegExp(
        '^\\s*(?:' +
        hiddenCommands
            .map(command =>
                command.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            )
            .join('|') +
        ')(?=\\s|$)',
        'i'
    );

    const rewardRegex =
        /canjeó\s+Abrir un sobre de cartas/i;

    function changeUsername() {
    const newUsername = prompt(
        'Introduce tu nuevo username de Twitch (sin @):',
        CONFIG.username
    );

    if (!newUsername || !newUsername.trim()) return;

    CONFIG.username = newUsername.trim().replace(/^@/, '');

    GM_setValue('username', CONFIG.username);

    console.log(
        '[Duel Assistant] Username actualizado:',
        CONFIG.username
    );

    alert('Username actualizado correctamente. Recarga Twitch para aplicar todos los cambios.');
}

    // ==========================================
    // ENVÍO DE COMANDOS A TWITCH
    // ==========================================

    function sendChatCommand(command, onSuccess) {
        const input = document.querySelector(
            '[data-a-target="chat-input"][contenteditable="true"]'
        );

        if (!input) {
            console.error(
                '[Duel Assistant] No se encontró el editor de Twitch.'
            );
            return;
        }

        input.focus();

        const clipboard = new DataTransfer();
        clipboard.setData('text/plain', command);

        const pasteEvent = new ClipboardEvent('paste', {
            clipboardData: clipboard,
            bubbles: true,
            cancelable: true
        });

        input.dispatchEvent(pasteEvent);

        setTimeout(() => {
            const currentInput = document.querySelector(
                '[data-a-target="chat-input"][contenteditable="true"]'
            );

            if (!currentInput) {
                console.error(
                    '[Duel Assistant] Editor desapareció.'
                );
                return;
            }

            currentInput.focus();

            currentInput.dispatchEvent(new KeyboardEvent('keydown', {
                key: 'Enter',
                code: 'Enter',
                keyCode: 13,
                which: 13,
                bubbles: true,
                cancelable: true
            }));

            currentInput.dispatchEvent(new KeyboardEvent('keyup', {
                key: 'Enter',
                code: 'Enter',
                keyCode: 13,
                which: 13,
                bubbles: true,
                cancelable: true
            }));

            if (onSuccess) onSuccess();

            console.log(
                '[Duel Assistant] Comando enviado:',
                command
            );

        }, 150);
    }

    // ==========================================
    // ESTILOS
    // ==========================================

    function addStyles() {
        if (document.getElementById('tda-styles')) return;

        const style = document.createElement('style');
        style.id = 'tda-styles';

        style.textContent = `
            .tda-title {
                font-size: 17px;
                font-weight: bold;
                color: #bf94ff;
                margin-bottom: 8px;
            }

            .tda-description {
                font-size: 13px;
                margin-bottom: 8px;
            }

            .tda-timer {
                font-size: 24px;
                font-weight: bold;
                margin: 10px;
            }

            .tda-button {
                width: 100%;
                padding: 12px;
                border: none;
                border-radius: 7px;
                background: #9147ff;
                color: white;
                font-size: 16px;
                font-weight: bold;
                cursor: pointer;
            }

            .tda-button:hover {
                background: #772ce8;
            }

            .tda-button:disabled {
                opacity: .5;
                cursor: default;
            }

            .tda-footer {
                font-size: 10px;
                color: #aaa;
                margin-top: 10px;
            }

            /* RARE HUNTER */

            .tda-rare-title {
                font-size: 18px;
                font-weight: bold;
                color: #ffd700;
                margin-bottom: 10px;
            }

            .tda-rare-card {
                font-size: 17px;
                font-weight: bold;
                color: #fff2b2;
                margin: 12px 0 5px;
                overflow-wrap: anywhere;
            }

            .tda-rare-rarity {
                font-size: 12px;
                font-weight: bold;
                color: #ffd700;
                letter-spacing: 1px;
                margin-bottom: 12px;
            }

            .tda-rare-description {
                font-size: 12px;
                color: #ddd;
                margin-bottom: 8px;
            }

            .tda-rare-timer {
                font-size: 25px;
                font-weight: bold;
                color: #ffd700;
                margin: 10px;
            }

            .tda-rare-button {
                width: 100%;
                padding: 12px;
                border: 1px solid #ffd700;
                border-radius: 7px;
                background: linear-gradient(135deg, #8a5a00, #d49b00);
                color: white;
                font-size: 14px;
                font-weight: bold;
                cursor: pointer;
            }

            .tda-rare-button:hover {
                background: linear-gradient(135deg, #aa7500, #edb900);
            }

            .tda-rare-button:disabled {
                opacity: .5;
                cursor: default;
            }

            .tda-decline-button {
                width: 100%;
                padding: 9px;
                margin-top: 8px;
                border: 1px solid #555;
                border-radius: 7px;
                background: #29292e;
                color: #ccc;
                font-size: 12px;
                font-weight: bold;
                cursor: pointer;
            }

            .tda-decline-button:hover {
                background: #414147;
                color: white;
            }
        `;

        document.head.appendChild(style);
    }

    // ==========================================
    // PANEL NORMAL
    // ==========================================

    function createPanel() {
        if (panel) return;

        addStyles();

        panel = document.createElement('div');

        panel.innerHTML = `
            <div class="tda-title">⚔ RETO DISPONIBLE</div>
            <div class="tda-description">
                ¡Sé el primero en aceptar!
            </div>
            <div class="tda-timer">15s</div>
            <button class="tda-button">¡ACEPTAR!</button>
            <button class="tda-decline-button">NO ACEPTAR</button>
            <div class="tda-footer">Twitch Duel Assistant</div>
        `;

        Object.assign(panel.style, {
            position: 'fixed',
            right: '25px',
            bottom: '100px',
            width: '230px',
            padding: '16px',
            background: '#18181b',
            color: 'white',
            border: '1px solid #9147ff',
            borderRadius: '12px',
            boxShadow: '0 4px 20px #0009',
            zIndex: '999999',
            fontFamily: 'Arial, sans-serif',
            textAlign: 'center',
            display: 'none'
        });

        document.body.appendChild(panel);

        panel.querySelector('.tda-button')
            .addEventListener('click', sendAccept);

        panel.querySelector('.tda-decline-button')
            .addEventListener('click', () => {
                closePanel('Reto rechazado manualmente');
            });
    }

    function closePanel(reason = '') {
        active = false;
        clearInterval(timer);

        if (panel) {
            panel.style.display = 'none';
        }

        if (reason) {
            console.log('[Duel Assistant]', reason);
        }
    }

    function showChallenge() {
        if (active) return;

        createPanel();

        active = true;
        deadline = Date.now() +
            CONFIG.challengeDuration * 1000;

        panel.style.display = 'block';

        const button = panel.querySelector('.tda-button');
        button.disabled = false;
        button.textContent = '¡ACEPTAR!';

        clearInterval(timer);

        timer = setInterval(() => {
            const remaining = Math.max(
                0,
                Math.ceil((deadline - Date.now()) / 1000)
            );

            panel.querySelector('.tda-timer').textContent =
                remaining + 's';

            if (remaining <= 0) {
                closePanel('Tiempo agotado');
            }
        }, 200);
    }

    // FUNCIÓN ORIGINAL RESTAURADA
    function sendAccept() {
        if (!active) return;

        const input = document.querySelector(
            '[data-a-target="chat-input"][contenteditable="true"]'
        );

        if (!input) {
            console.error(
                '[Duel Assistant] No se encontró el editor de Twitch.'
            );
            return;
        }

        input.focus();

        const clipboard = new DataTransfer();
        clipboard.setData('text/plain', '!aceptar');

        const pasteEvent = new ClipboardEvent('paste', {
            clipboardData: clipboard,
            bubbles: true,
            cancelable: true
        });

        input.dispatchEvent(pasteEvent);

        setTimeout(() => {
            const currentInput = document.querySelector(
                '[data-a-target="chat-input"][contenteditable="true"]'
            );

            if (!currentInput) {
                console.error(
                    '[Duel Assistant] Editor desapareció.'
                );
                return;
            }

            currentInput.focus();

            currentInput.dispatchEvent(new KeyboardEvent('keydown', {
                key: 'Enter',
                code: 'Enter',
                keyCode: 13,
                which: 13,
                bubbles: true,
                cancelable: true
            }));

            currentInput.dispatchEvent(new KeyboardEvent('keyup', {
                key: 'Enter',
                code: 'Enter',
                keyCode: 13,
                which: 13,
                bubbles: true,
                cancelable: true
            }));

            closePanel('Intento de envío de !aceptar');

            console.log('[Duel Assistant] Comando enviado.');

        }, 150);
    }

    // ==========================================
    // PANEL RARE HUNTER
    // ==========================================

    function createRarePanel() {
        if (rarePanel) return;

        addStyles();

        rarePanel = document.createElement('div');

        rarePanel.innerHTML = `
            <div class="tda-rare-title">
                ✨ RARE HUNTER ✨
            </div>

            <div class="tda-rare-description">
                ¡Ha aparecido una carta especial!
            </div>

            <div class="tda-rare-card"></div>
            <div class="tda-rare-rarity"></div>

            <div class="tda-rare-timer">30s</div>

            <button class="tda-rare-button">
                ¡RETAR RARE HUNTER!
            </button>

            <div class="tda-footer">
                Twitch Duel Assistant
            </div>
        `;

        Object.assign(rarePanel.style, {
            position: 'fixed',
            right: '25px',
            bottom: '100px',
            width: '250px',
            padding: '17px',
            background: 'linear-gradient(145deg, #302000, #17130a)',
            color: 'white',
            border: '2px solid #d4a017',
            borderRadius: '12px',
            boxShadow: '0 4px 25px #d4a01755',
            zIndex: '1000000',
            fontFamily: 'Arial, sans-serif',
            textAlign: 'center',
            display: 'none'
        });

        document.body.appendChild(rarePanel);

        rarePanel.querySelector('.tda-rare-button')
            .addEventListener('click', sendRareDuel);
    }

    function closeRarePanel(reason = '') {
        rareActive = false;
        clearInterval(rareTimer);

        if (rarePanel) {
            rarePanel.style.display = 'none';
        }

        if (reason) {
            console.log('[Duel Assistant] Rare Hunter:', reason);
        }
    }

    function showRareHunter(cardName, rarity) {
        createRarePanel();

        rareActive = true;

        rareDeadline = Date.now() +
            CONFIG.rareHunterDuration * 1000;

        rarePanel.querySelector('.tda-rare-card').textContent =
            '✨ ' + cardName;

        rarePanel.querySelector('.tda-rare-rarity').textContent =
            rarity.toUpperCase();

        const button = rarePanel.querySelector('.tda-rare-button');
        button.disabled = false;
        button.textContent = '¡RETAR RARE HUNTER!';

        rarePanel.style.display = 'block';

        clearInterval(rareTimer);

        rareTimer = setInterval(() => {
            const remaining = Math.max(
                0,
                Math.ceil((rareDeadline - Date.now()) / 1000)
            );

            rarePanel.querySelector('.tda-rare-timer').textContent =
                remaining + 's';

            if (remaining <= 0) {
                closeRarePanel('Tiempo agotado');
            }
        }, 200);
    }

    function sendRareDuel() {
        if (!rareActive) return;

        sendChatCommand('!duel', () => {
            closeRarePanel('Intento de envío de !duel');
        });
    }

    // ==========================================
    // MENSAJES NORMALES DEL CHAT
    // ==========================================
    function normalizeUsername(value) {
    return String(value || '')
        .trim()
        .replace(/^@/, '')
        .toLowerCase();
}

    function processLine(line) {
        if (!line || processed.has(line)) return;

        const usernameElement = line.querySelector(
            '[data-a-target="chat-message-username"]'
        );

        const author = normalizeUsername(
            line.getAttribute('data-a-user') ||
            usernameElement?.getAttribute('data-a-user') ||
            usernameElement?.textContent
        );

        const body = line.querySelector(
            '[data-a-target="chat-line-message-body"]'
        );

        const message = (
            body?.innerText ||
            body?.textContent ||
            line.innerText ||
            ''
        ).trim();

        if (!author || !message) return;

        const myUsername = normalizeUsername(CONFIG.username);

        // Detectar Rare Hunter antes del filtro de menciones.
        if (author === 'se3cret') {
            const rareMatch = message.match(rareHunterRegex);

            if (rareMatch) {
                const cardName = rareMatch[1].trim();
                const rarity = rareMatch[2].trim();

                showRareHunter(cardName, rarity);

                line.style.display = '';
                processed.add(line);
                return;
            }
        }

        // Filtro especial exclusivamente para se3cret.
        // Mostrar mensajes que me mencionen o que sean generales.
        // Ocultar mensajes dirigidos exclusivamente a otros usuarios.
        if (author === 'se3cret') {
            const escapedUsername = myUsername.replace(
                /[.*+?^${}()|[\]\\]/g,
                '\\$&'
            );

            const mentions = [
                ...line.querySelectorAll(
                    '[data-a-target="chat-message-mention"]'
                )
            ];

            const mentionsMe = mentions.some(mention => {
                return normalizeUsername(mention.textContent) === myUsername;
            }) || new RegExp(
                '@\\s*' + escapedUsername + '(?![a-zA-Z0-9_])',
                'i'
            ).test(message);

            const mentionsAnyone =
                mentions.length > 0 ||
                /@[a-zA-Z0-9_]+/.test(message);

            if (!mentionsMe && mentionsAnyone) {
                line.style.display = 'none';
                processed.add(line);
                return;
            }

            // Es una mención hacia mí o un mensaje general.
            line.style.display = '';
        }

        // Detectar anuncio de reto normal.
        if (challengeRegex.test(message)) {
            console.log(
                '[Duel Assistant] Reto detectado:',
                author,
                message
            );

            if (CONFIG.hideDuelMessages) {
                line.style.display = 'none';
            }

            showChallenge();
            processed.add(line);
            return;
        }

        // Detectar aceptación exacta.
        if (acceptRegex.test(message)) {
            console.log(
                '[Duel Assistant] Aceptación detectada:',
                author,
                message
            );

            if (CONFIG.hideDuelMessages) {
                line.style.display = 'none';
            }

            processed.add(line);
            return;
        }

        // Ocultar comandos específicos.
        if (CONFIG.hideCommands && commandRegex.test(message)) {
            line.style.display = 'none';
            processed.add(line);
            return;
        }

        // Ocultar mensaje de canje del reto.
        if (redeemRegex.test(message)) {
            if (CONFIG.hideDuelMessages) {
                line.style.display = 'none';
            }

            processed.add(line);
            return;
        }

        processed.add(line);
    }

    // ==========================================
    // FILTRO DE RECOMPENSAS
    // ==========================================

    function processRewardLine(line) {
        if (!line || processedRewards.has(line)) return;

        if (!line.matches(
            '[data-test-selector="user-notice-line"]'
        )) return;

        const fullRewardText = (
            line.innerText ||
            line.textContent ||
            ''
        ).replace(/\s+/g, ' ').trim();

        // Detectar recompensa "Retar a duelo canjeado".
        if (duelRewardRegex.test(fullRewardText)) {
            console.log(
                '[Duel Assistant] Recompensa de reto detectada:',
                fullRewardText
            );

            if (CONFIG.hideDuelMessages) {
                line.style.display = 'none';
            }

            showChallenge();
            processedRewards.add(line);
            return;
        }

        // Filtro anterior de "Abrir un sobre de cartas".
        const elements = [
            line,
            ...line.querySelectorAll('div')
        ];

        let rewardText = '';

        for (const element of elements) {
            const directText = Array.from(element.childNodes)
                .filter(node => node.nodeType === Node.TEXT_NODE)
                .map(node => node.textContent)
                .join(' ')
                .trim();

            if (rewardRegex.test(directText)) {
                rewardText = directText;
                break;
            }
        }

        if (!rewardText) return;

        const authorMatch = rewardText.match(
            /^\s*([^\s]+)\s+canjeó\s+Abrir un sobre de cartas/i
        );

        if (!authorMatch) return;

        const author = normalizeUsername(authorMatch[1]);
        const myUsername = normalizeUsername(CONFIG.username);

        if (author === myUsername) {
            line.style.display = '';
        } else {
            line.style.display = 'none';

            console.log(
                '[Duel Assistant] Recompensa ocultada:',
                author
            );
        }

        processedRewards.add(line);
    }

    // ==========================================
    // DETECCIÓN DE MENSAJES Y NOTIFICACIONES
    // ==========================================

    function scanNode(node) {
        if (!node) return;

        if (node.nodeType === Node.TEXT_NODE) {
            const parent = node.parentElement;

            const rewardLine = parent?.closest(
                '[data-test-selector="user-notice-line"]'
            );

            if (rewardLine) {
                processRewardLine(rewardLine);
            }

            const chatLine = parent?.closest(
                '[data-a-target="chat-line-message"]'
            );

            if (chatLine) {
                processLine(chatLine);
            }

            return;
        }

        if (!(node instanceof Element)) return;

        const chatSelector =
            '[data-a-target="chat-line-message"]';

        const rewardSelector =
            '[data-test-selector="user-notice-line"]';

        if (node.matches(chatSelector)) {
            processLine(node);
        }

        if (node.matches(rewardSelector)) {
            processRewardLine(node);
        }

        node.querySelectorAll(chatSelector)
            .forEach(processLine);

        node.querySelectorAll(rewardSelector)
            .forEach(processRewardLine);
    }

    // ==========================================
    // OBSERVADOR DE TWITCH
    // ==========================================

    const observer = new MutationObserver(mutations => {
        for (const mutation of mutations) {
            for (const node of mutation.addedNodes) {
                scanNode(node);
            }

            if (mutation.type === 'characterData') {
                scanNode(mutation.target);
            }
        }
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true
    });

    // Procesar mensajes y recompensas existentes.
    scanNode(document.body);

    console.log(
        '[Duel Assistant] Iniciado correctamente v3.1.1'
    );

})();
