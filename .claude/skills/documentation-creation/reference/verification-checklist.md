# Documentation Verification Checklist

- [ ] The doc states its audience and the task it supports.
- [ ] Frontend conventions it touches (React, MUI, Emotion, i18n, testing,
      Docker-backed commands) are explained, not assumed.
- [ ] Workflows that change code include their verification steps.
- [ ] Referenced files exist or are clearly proposed new files.
- [ ] Make targets exist in `Makefile`.
- [ ] Code fences include languages.
- [ ] No backend-only commands are used for frontend docs.
- [ ] Markdown passes `make lint-md`.
- [ ] Workflow docs mention `make format` before `make lint` for code changes.
- [ ] BMAD assets are not mirrored into `.claude/skills`; they live in the
      `bmalph init` locations (`_bmad/`, `.claude/commands/`, `.agents/skills`).
