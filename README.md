# wifiapkmoisesromero

# Sistema de acceso Wi‑Fi con códigos por tiempo

Este proyecto incluye:

- `server/`: Backend Node/Express que genera y valida códigos de acceso temporales y sirve un portal cautivo web.
- `admin-app/`: Esqueleto de app React Native (Expo) para administrar y generar códigos.

## Cómo ejecutar el portal y backend

1. Abre `server/` y ejecuta:
   - `npm install`
   - `node index.js` (o `set PORT=3001 && node index.js` en PowerShell si el 3000 está ocupado)
2. Abre en el navegador `http://localhost:3001/` para el portal.

## API

- `POST /api/vouchers` body: `{ durationMinutes: number, note?: string }`
  - Respuesta: `{ code, createdAt, expiresAt, durationMinutes, note }`
- `GET /api/vouchers`
  - Lista de códigos generados.
- `POST /api/validate` body: `{ code: string }`
  - Respuesta: `{ valid: boolean, remainingMinutes?: number, expiresAt?: number, reason?: string }`

## App administrativa (React Native / Expo)

La carpeta `admin-app/` contiene `App.js` para:

- Generar códigos por minutos.
- Listar y ver expiración.

Para correrla:

1. Instala Expo CLI si no la tienes: `npm i -g expo-cli`
2. Inicializa un proyecto Expo (en otra carpeta si prefieres):
   - `npx create-expo-app wifi-admin --template blank`
3. Copia `admin-app/App.js` sobre el `App.js` de tu proyecto.
4. En el archivo, ajusta `API_BASE` a la IP/host donde corre el backend.
5. Ejecuta `npm run start` (Metro) y prueba en Android/iOS.

### Construir APK

Para construir APK fácil, usa EAS (Expo Application Services):

- `npm install -g eas-cli`
- En el proyecto Expo: `eas build -p android --profile preview`
- Requiere login en Expo y configuración inicial (`eas build:configure`).

## Integración con router (portal cautivo real)

Un APK por sí solo no puede cortar/permitir internet a otros dispositivos; eso debe hacerlo el router o el controlador Wi‑Fi. Lo habitual es integrar con un portal cautivo/AAA:

- **OpenWrt + Nodogsplash**: redirige clientes no autenticados al portal. Cuando el código se valida, el router abre el acceso (añade reglas de firewall/MAC).
  - Configura `RedirectURL` al servidor (`http://TU_SERVIDOR/`).
  - Implementa la URL de éxito que Nodogsplash espera (External Auth). Nuestro `POST /api/validate` te dice si el código es válido; al validar, redirige a esa URL de éxito.
- **CoovaChilli + FreeRADIUS**: usa vouchers con expiración; el backend puede generar usuarios temporales y tiempos de sesión.
- **MikroTik Hotspot**: genera usuarios con `Limit Uptime`; el APK puede crear cuentas vía API de RouterOS.
- **UniFi**: portal cautivo con vouchers; genera y gestiona desde su controlador o API.

## Control del Wi‑Fi (listar, bloquear y permitir por tiempo)

El backend incluye endpoints para controlar dispositivos conectados al Wi‑Fi:

- `GET /api/router/clients` → lista clientes conectados y su cantidad.
- `POST /api/router/block` body: `{ mac }` → bloquea por MAC.
- `POST /api/router/unblock` body: `{ mac }` → desbloquea.
- `POST /api/router/allow-for` body: `{ mac, minutes }` → permite por X minutos, luego bloquea automáticamente.

Proveedor configurable (mock/openwrt):

- Por defecto usa `mock` (sin router real) para pruebas.
- Para OpenWrt vía SSH, configura variables de entorno al iniciar el servidor:
  - `ROUTER_PROVIDER=openwrt`
  - `ROUTER_HOST=192.168.1.1`
  - `ROUTER_USER=root`
  - `ROUTER_PASS=<tu_password>`

Notas OpenWrt:

- La implementación usa `ubus hostapd.* get_clients` para obtener clientes.
- Bloqueo se realiza añadiendo MAC a `wireless.@wifi-iface[0].maclist` con `macfilter='deny'` y recargando Wi‑Fi.
- Ajusta el índice `@wifi-iface[0]` según tu configuración si tienes múltiples SSIDs.

UI de administración:

- Abre `http://localhost:3001/admin.html` para ver clientes y aplicar acciones.


### Flujo recomendado

1. Cliente se conecta al Wi‑Fi y es redirigido al portal (`server/public/index.html`).
2. Introduce código.
3. El backend valida y devuelve tiempo restante.
4. El portal redirige a la URL de éxito del router para conceder acceso durante el tiempo del código.
5. Al expirar, el router corta el acceso y vuelve a redirigir al portal.

## Seguridad y producción

- Usa HTTPS y un dominio para el portal.
- Almacena vouchers en una base de datos (PostgreSQL/MySQL) en vez de memoria.
- Genera códigos con longitud mayor y registro de cliente (MAC/IP) si el router lo soporta.
- Limita intentos de validación y registra auditoría.

## Próximos pasos

- Añadir base de datos y panel web de administración.
- Integración específica con tu router (OpenWrt/MikroTik/UniFi) según equipos disponibles.
- Diseño de portal a medida y marca.

## Despliegue con Termux (backend)

1. Instala Node y Git:
   - `pkg update && pkg upgrade`
   - `pkg install nodejs git`
2. Clona el repositorio:
   - `git clone https://github.com/programadorxz1crm-byte/wifiapkmoisesromero.git`
   - `cd wifiapkmoisesromero/server`
3. Instala dependencias:
   - `npm install`
4. Exporta variables si usarás OpenWrt:
   - `export ROUTER_PROVIDER=openwrt`
   - `export ROUTER_HOST=192.168.1.1`
   - `export ROUTER_USER=root`
   - `export ROUTER_PASS=tu_password`
5. Ejecuta el servidor:
   - `export PORT=3001 && node index.js`
6. Mantén el proceso activo:
   - Instala `tmux`: `pkg install tmux` y corre en una sesión.
   - O instala `pm2`: `npm i -g pm2` y usa `pm2 start index.js --name wifi-server`.