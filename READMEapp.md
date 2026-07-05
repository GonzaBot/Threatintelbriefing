# Threat Intel Briefing

Threat Intel Briefing es una aplicación web para monitorear noticias y amenazas de ciberseguridad en tiempo real, resumirlas con inteligencia artificial y organizarlas por criticidad, categoría y fecha.

## ¿Qué hace?

- Reúne titulares y alertas de seguridad por categoría.
- Prioriza los hallazgos más críticos con un resumen tipo briefing.
- Permite guardar artículos destacados para revisarlos después.
- Mantiene un historial por fecha para consultar reportes anteriores.

## Vista general

La interfaz presenta:
- un tablero diario con artículos filtrables por categoría,
- un panel de briefing generado con IA para resaltar los eventos más relevantes,
- una sección de guardados y un historial de archivos por día.

## Requisitos

- Node.js 18 o superior
- npm 9 o superior

## Instalación

1. Clona este repositorio:
   ```bash
   git clone <url-del-repositorio>
   cd Threatintelbriefing
   ```
2. Instala las dependencias:
   ```bash
   npm install
   ```
3. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```
4. Abre la URL que aparece en la terminal, normalmente:
   ```text
   http://localhost:5173
   ```

## Configuración de la API key de Anthropic

Para que la app pueda generar resúmenes con Claude, crea un archivo `.env` en la raíz del proyecto con este contenido:

```env
VITE_ANTHROPIC_API_KEY=tu_api_key_aquí
```

Luego reinicia la app con:

```bash
npm run dev
```

## Advertencia de seguridad

La API key nunca debe subirse al repositorio. Este proyecto ya incluye un archivo `.gitignore` configurado para excluir archivos `.env`, tokens y otros archivos sensibles.

## Tecnologías usadas

- React
- Vite
- Tailwind CSS
- lucide-react
- Anthropic API (Claude)

## Cómo fue construido

Este proyecto fue desarrollado con vibe coding y Claude como ejercicio de clase para explorar cómo construir una interfaz de threat intelligence de forma rápida, visual y funcional.
