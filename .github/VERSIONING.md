# Sistema de Versionado Automático con IA (`M.F.H`)

Este repositorio usa versionado automatizado sobre la rama **`main`** impulsado por **GitHub Actions + GitHub Models** (`models.github.ai`).

## Esquema `M.F.H` (`Major . Features . Hotfix`)

| Posición | Etiqueta GitHub | Modo | Ejemplo | Cuándo se incrementa |
| :--- | :--- | :--- | :--- | :--- |
| **M** (Principal) | `version:major` | **Manual** | `1.2.3 → 2.0.0` | Cambios grandes o incompatibilidades **Back ↔ Front** (breaking changes). La IA alerta cuando detecta riesgo, pero un humano decide aplicarlo. |
| **F** (Features) | `version:minor` | **Automático (IA)** | `1.2.3 → 1.3.0` | Nuevas funcionalidades, pantallas/módulos o cambios funcionales compatibles. |
| **H** (Hotfix) | `version:patch` | **Automático (IA)** | `1.2.3 → 1.2.4` | Correcciones de bugs, hotfixes, ajustes visuales/validaciones menores. |
| — | `version:none` | **Automático (IA)** | Sin cambio | Exclusivamente docs, tests, CI o formato sin impacto funcional. |

## Flujo de trabajo

1. **Al abrir o actualizar un PR hacia `main`** (`.github/workflows/ai-version-evaluate.yml`):
   - Envía título, commits y diff filtrado del PR a **GitHub Models** (modelo por defecto: `openai/gpt-4.1-mini`).
   - Crea automáticamente las etiquetas `version:*` si aún no existen en el repositorio.
   - Asigna `version:minor`, `version:patch` o `version:none` y publica/actualiza un único comentario con la versión propuesta y justificación.
   - Si detecta cambios en contratos API o posibles breaking changes, muestra una alerta `WARNING` sugiriendo evaluar `version:major`.
   - Si detecta que el PR editó manualmente `"version"` en `package.json`, muestra una alerta `CAUTION` para evitar un doble incremento al hacer merge.
   - **Override humano:**
     - Si alguien aplica `version:major` manualmente, la IA **nunca** lo sobrescribe.
     - Para cambiar cualquier decisión antes de hacer merge, basta con cambiar la etiqueta `version:*` del PR *(si empujas nuevos commits después de cambiar `minor`/`patch`/`none`, el evaluador volverá a ejecutarse)*.
   - **Resiliencia:** Si GitHub Models alcanza su límite de peticiones, aplica un fallback determinista basado en Conventional Commits.

2. **Al hacer merge a `main`** (`.github/workflows/version-release.yml`):
   - Lee la etiqueta final del PR (`version:major` > `version:minor` > `version:patch` > `version:none`).
   - Actualiza `package.json` y `CHANGELOG.md`. *(Si deseas exponer la versión en runtime como `VITE_VERSION` o `dist/version.json`, puedes leer `package.json` desde `vite.config.mts`.)*
   - Crea el commit `chore(release): X.Y.Z [skip ci]`, el tag anotado `X.Y.Z` y el **GitHub Release**.
   - Si el release es `MAJOR` y existe `secrets.TEAMS_WEBHOOK`, envía una alerta a MS Teams *(si no está configurado, se omite sin error)*.

3. **Incremento manual (`MAJOR`, `MINOR` o `PATCH`) sin PR**:
   - Ir a **Actions → Version Release (main) → Run workflow**, elegir `major` (por defecto) y escribir el motivo.

## Reglas del equipo

- **No edites `"version"` en `package.json` dentro de un PR:** el workflow de release incrementa la versión automáticamente al hacer merge a `main`.
- **Usa la plantilla de PR** (`.github/pull_request_template.md`) y títulos claros (preferiblemente Conventional Commits: `feat:`, `fix:`, `docs:`, etc.) para mejorar la evaluación de la IA y el fallback determinista.
- **No hagas push directo a `main`:** el release automático se dispara al fusionar PRs o mediante `workflow_dispatch`.

## Configuración en GitHub

- **GitHub Models:** Ya está habilitado vía `permissions: models: read` con el `GITHUB_TOKEN` integrado (sin API keys externas).
  - *Opcional:* Puedes cambiar el modelo creando la variable de repositorio `AI_VERSION_MODEL` (por ejemplo, `openai/gpt-4.1` o `openai/gpt-4.1-mini`).
- **Branch Protection / Ruleset recomendado en `main`:**
  - Requerir Pull Request antes de hacer merge a `main`.
  - Requerir el status check **`Evaluar incremento de versión (M.F.H)`** para asegurar que cada PR reciba su etiqueta `version:*` antes de fusionarse.
- **Si la rama `main` tiene Branch Protection que bloquea push de `github-actions[bot]`:**
  - Permite bypass al actor de GitHub Actions en la regla de protección, **o** agrega un secret llamado `RELEASE_TOKEN` (Fine-grained PAT con `Contents: Read & Write` y `Pull requests: Read`). El workflow lo usará automáticamente con fallback a `GITHUB_TOKEN`.

## Cómo replicarlo en el Backend (Laravel)

Los mismos 4 archivos (`ai-version-evaluate.yml`, `version-release.yml`, `ai-version-evaluate.mjs` y `bump-version.mjs`) funcionan sin cambios de código en el repositorio de Backend haciendo únicamente 3 ajustes:

1. Crear un archivo `version.json` en la raíz del Backend:
   ```json
   {
     "version": "1.0.0"
   }
   ```
   *(Y exponerlo en `config/app.php` o en un header `X-API-Version` / endpoint `/api/version`).*
2. En `.github/workflows/ai-version-evaluate.yml`, cambiar:
   ```yaml
   REPO_TYPE: backend
   VERSION_FILE: version.json
   ```
3. En `.github/workflows/version-release.yml`, cambiar `VERSION_FILE: version.json` en el bloque `env:` del job `release`.
