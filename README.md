# Vibe Coding: Threat Intel Briefing

Este repositorio no es solo una app de inteligencia de amenazas: es un ejemplo didáctico para aprender a construir software con vibe coding, usando instrucciones en lenguaje natural, iteración rápida y depuración guiada.

La idea central es enseñar cómo convertir un prompt inicial en una aplicación funcional, entendiendo no solo qué se hizo, sino por qué se hizo así.

## ¿Por qué existe este proyecto?

Este ejercicio está inspirado en el informe de clase contenido en [Informe_Vibe_Coding_v2.docx](Informe_Vibe_Coding_v2.docx). El objetivo es mostrar que el vibe coding no consiste solo en “pedirle cosas a la IA”, sino en:

- definir una arquitectura clara,
- pedir el problema de forma estructurada,
- validar resultados,
- corregir errores reales,
- y documentar lo aprendido.

## ¿Qué hace la app?

La aplicación presenta un briefing diario de ciberseguridad con estas funciones:

- navegación por categorías como CVEs, brechas, malware y ataques en Latinoamérica,
- filtros por categoría y búsqueda de titulares,
- generación de un resumen ejecutivo con IA,
- guardado de artículos destacados,
- historial diario de reportes,
- caché para recargar más rápido.

## Lo que este repo enseña sobre vibe coding

### 1. La arquitectura importa

Un prompt grande y ambicioso suele fallar si pide demasiado en una sola pasada. En este proyecto, la solución correcta fue dividir el trabajo en llamadas más pequeñas y paralelas, una por categoría.

### 2. La búsqueda real vale más que inventar contenido

La versión corregida de la app usa búsqueda web real en lugar de generar noticias plausibles de forma artificial. Eso la hace mucho más útil como herramienta.

### 3. Los errores no siempre son lo que parecen

Uno de los aprendizajes más valiosos de este ejercicio fue diagnosticar que un fallo de JSON no era automáticamente un problema de autenticación. Aprender a diferenciar errores de red, de autenticación y de formato es crucial.

### 4. No todo lo que “parece funcionar” está bien

En este proyecto también apareció un problema visual por el uso de clases de Tailwind no soportadas en el entorno del artifact. La lección fue simple: un código que no muestra un error puede seguir sin funcionar correctamente.

### 5. Proteger secretos es parte del proceso

Nunca conviene subir claves de API ni tokens al repositorio. Este proyecto ya incluye medidas básicas para evitarlo.

## Estructura del proyecto

- [src/App.jsx](src/App.jsx): lógica principal de la app y UI.
- [src/main.jsx](src/main.jsx): punto de entrada de React.
- [src/index.css](src/index.css): estilos globales.
- [package.json](package.json): dependencias y scripts.
- [vite.config.js](vite.config.js): configuración de Vite.
- [ThreatIntelBriefing.jsx](ThreatIntelBriefing.jsx): versión de referencia / prototipo anterior.

## Requisitos

- Node.js 18 o superior
- npm 9 o superior

## Inicio rápido

1. Clona el repositorio:
   ```bash
   git clone <url-del-repositorio>
   cd Threatintelbriefing
   ```

2. Instala las dependencias:
   ```bash
   npm install
   ```

3. Crea un archivo .env en la raíz del proyecto con tu clave de Anthropic:
   ```env
   VITE_ANTHROPIC_API_KEY=tu_api_key_aqui
   ```

4. Inicia la app:
   ```bash
   npm run dev
   ```

5. Abre la URL que aparecerá en la terminal, normalmente:
   ```text
   http://localhost:5173
   ```

## Configuración de la API key

La app usa la API de Anthropic para recuperar noticias y generar el briefing. Para que funcione localmente, necesitas una clave válida y configurarla en la variable de entorno mencionada arriba.

> Nunca subas la clave a GitHub ni al historial del repositorio. El proyecto ya está preparado para ignorar archivos sensibles como .env.

## Tecnologías usadas

- React
- Vite
- Tailwind CSS
- lucide-react
- Anthropic API

## Cómo fue construido

Este proyecto fue desarrollado como ejercicio de clase de vibe coding con Claude, con foco en el proceso de construcción, depuración y enseñanza más que en la app en sí misma.

## Sugerencia para usarlo como material de clase

Si quieres usar este repositorio para enseñar vibe coding, conviene destacar estos puntos:

- empezar con un prompt claro y bien estructurado,
- separar el problema en pasos pequeños,
- revisar el resultado con criterio,
- corregir errores uno por uno,
- y documentar las decisiones técnicas.

Ese proceso suele ser más valioso que el producto final mismo.
