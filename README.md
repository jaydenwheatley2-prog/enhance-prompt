# Enhance prompt

A Claude Code mod that adds an **✨ Enhance prompt** button above the prompt box. Press it and Claude Sonnet rewrites your draft to be clearer and more ambitious. Nothing is sent until you send it.

- **In the desktop, web, VS Code and mobile apps**, the enhanced prompt is shown above the box, where you can edit it, then **Copy** it or press **Put in prompt box**. If your app doesn't share its prompt box with mods, a small field opens first: type or paste your prompt there and press **✨ Enhance**.
- **In the terminal**, the draft is rewritten in the prompt box.

**Undo** brings back what you wrote.

- Reads your last few messages, so it knows what "fix that" refers to.
- Keeps image and pasted-text placeholders.
- Leaves `/` commands and `!` shell lines in the prompt box alone.

Whether **Copy** and **Put in prompt box** work depends on your app and its version. If one is blocked you get a message, and you can select the text and copy it yourself.

Each press makes one Sonnet request through your own Claude session, which counts toward your usage.

## Install

At the prompt of a terminal session:

```
/plugin install enhance-prompt --marketplace jaydenwheatley2-prog/enhance-prompt
```

Answer `y` to add the marketplace, then choose a scope.

From a shell:

```
claude plugin install enhance-prompt --marketplace jaydenwheatley2-prog/enhance-prompt
```

In the desktop app: click + next to the prompt box, then Plugins, Add marketplace with `jaydenwheatley2-prog/enhance-prompt`, then Add plugin.

If the repository is private, your machine needs a git credential for github.com that can read it.

## Change the rewriting style

Edit `SYSTEM` in `hooks/register.tsx`.
