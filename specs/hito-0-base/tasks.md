# Hito 0: Base del proyecto (tareas)

Estado: borrador para tu revisión. Deriva de `specs/plan.md`. No tiene spec funcional; su criterio de "hecho" es que el esqueleto funcione.

- [x] T1: `git init`, `.gitignore` (incluye `.env*`, `node_modules`, `dist`) y primer commit. Hecho si `git status` está limpio y `.env` no se versiona.
- [x] T2: crear el proyecto Vite + React + TypeScript en la raíz y confirmar versiones. Hecho si `npm run dev` abre la página inicial.
- [x] T3: instalar y configurar Tailwind CSS y HeroUI (versiones compatibles). Hecho si un botón de HeroUI se ve bien en móvil y escritorio.
- [x] T4: ESLint + Prettier. Hecho si `npm run lint` pasa sin errores.
- [x] T5: Vitest (+ Testing Library) con un test de ejemplo. Hecho si `npm test` pasa.
- [x] T6: crear `src/domain/constantes.ts` y `src/lib/tiempo` (Europa/Madrid, plazo de aviso 2 h, mayoría de edad 18), con tests. Hecho si los tests pasan.
- [x] T7: **tú** creas el proyecto Supabase de desarrollo y me das la URL y la `anon key` (nunca la `service_role`); yo creo `.env.local` y `.env.example`. Hecho si el cliente `src/lib/supabase` responde.
- [x] T8: enlazar la CLI con `npx supabase` (login y `link`), crear `supabase/migrations/` y generar tipos TypeScript. Hecho si el comando de tipos funciona.
- [x] T9: añadir al `CLAUDE.md` los comandos reales (dev, build, lint, test, un solo test, migraciones y tipos). Hecho si coinciden con `package.json`.
- [ ] T10: entrada en `DIARIO.md` y revisión contigo.
