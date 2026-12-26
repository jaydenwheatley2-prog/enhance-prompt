# Enhance prompt

A Claude Code mod that adds an **✨ Enhance prompt** button above the prompt box. Press it and Claude Sonnet rewrites your draft to be clearer and more ambitious. The result goes back in the box for you to edit or send, and **Undo** restores what you wrote.

- Reads your last few messages, so it knows what "fix that" refers to.
- Keeps image and pasted-text placeholders.
- Never overwrites a draft you edited while it was working.
- Leaves `/` commands and `!` shell lines alone.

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
