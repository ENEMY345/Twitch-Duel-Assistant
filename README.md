# ⚔ Twitch Duel Assistant

**A simple assistant for Twitch duel challenges and Rare Hunter events.**

Twitch Duel Assistant is a free userscript designed to make participating in Twitch chat challenges easier and more convenient.

It automatically detects duel events and displays interactive panels so you don't have to constantly watch the chat.

---

## ✨ Features

### ⚔ Normal Duel Challenges

- Automatically detects available duel challenges.
- Displays a 15-second countdown.
- Accept challenges with one click using `!aceptar`.
- Dismiss challenges without accepting them.
- Keeps the panel visible even if another viewer sends `!aceptar`.

### ✨ Rare Hunter

- Automatically detects Rare Hunter events.
- Displays the card name and rarity.
- Supports different rarities.
- Shows a 30-second countdown.
- Challenge the Rare Hunter with one click using `!duel`.

### 🧹 Chat Filtering

- Hide selected chat commands.
- Hide duel-related messages.
- Filter certain messages from the bot.

---

## 📸 Screenshots

Screenshots of the assistant in action:

**Normal Duel Challenge**

<img width="302" height="388" alt="image" src="https://github.com/user-attachments/assets/8b4f95a8-36e1-421e-8ec4-b31e378c6ffa" />


**Rare Hunter**

<img width="319" height="397" alt="image" src="https://github.com/user-attachments/assets/4cef2604-b098-4078-8999-3bb628090e8c" />


---

## 📥 Installation Guide

Don't worry! You don't need any programming knowledge.

### Step 1 – Install Tampermonkey

Tampermonkey is a browser extension that allows users to install and run custom scripts.

Download it from the official website:

https://www.tampermonkey.net/

### Step 2 – Install Twitch Duel Assistant

Click the link below:

[**INSTALL TWITCH DUEL ASSISTANT**](https://raw.githubusercontent.com/ENEMY345/Twitch-Duel-Assistant/main/Twitch-Duel-Assistant.user.js)

Tampermonkey will open an installation screen.

Review the script and click **Install**.

### Step 3 – Configure your Twitch username

After installation:

1. Open the Tampermonkey dashboard.
2. Find Twitch Duel Assistant.
3. Click Edit.
4. Find the `CONFIG` section near the beginning of the script.
5. Replace `YOUR_TWITCH_USERNAME` with your Twitch username.

Example:

```javascript
username: 'YOUR_TWITCH_USERNAME',
```

6. Save the script.

That's it! Visit a Twitch channel where the duel system is supported.

---

## 🔒 Privacy & Security

Transparency is important.

- The source code is publicly available.
- The script does not require your Twitch password.
- It does not request your authentication tokens or cookies.
- It does not intentionally transmit personal information to external servers.
- Its functionality runs locally in your browser.

You can inspect the source code before installing it.

---

## ❓ Frequently Asked Questions

**Does it work on every Twitch channel?**

No. It is designed for channels that use the specific duel and Rare Hunter systems recognized by this script.

**Is it free?**

Yes. The script is free to use.

**Can I uninstall it?**

Yes. Open the Tampermonkey dashboard, find Twitch Duel Assistant and remove or disable it.

**Why isn't the assistant detecting challenges?**

Twitch may change its chat interface or the bot's messages. Make sure you are using the latest version.

**Can I suggest new features or report bugs?**

Absolutely! Open an issue in this GitHub repository.

---

## ⚠️ Disclaimer

Twitch Duel Assistant is an independent community project.

It is not affiliated with, endorsed by, or officially supported by Twitch.

Twitch may change its website or chat system, which can affect the functionality of this script.

---

**Enjoy your duels! ⚔**
