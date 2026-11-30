# Cliente público del Observatorio

Aplicación React/Vite independiente para consultar información pública del portal
de denuncias. Conserva el panel administrativo en `../front`.

El catálogo público muestra únicamente categorías de atención y contenido
informativo. No publica denuncias, datos personales ni evidencias. La API puede
configurarse en `.env` con `VITE_PUBLIC_API_URL`; por defecto usa
`http://localhost:8000/api/v1/publico`.

Los detalles se pueden abrir con `/catalogo/{id}` y también admiten acceso
directo por URL, recarga y navegación atrás/adelante del navegador.

## Ejecutar

```bash
npm install
npm run dev -- --port 5174
```

Inicia Laravel en `http://localhost:8000`. Los endpoints públicos son:

- `GET /api/v1/publico/catalogo`
- `GET /api/v1/publico/catalogo/{id}`
- `GET /api/v1/publico/informacion`

Estas consultas no envían `Authorization` ni requieren iniciar sesión. En la
pestaña Network, comprueba los códigos HTTP y que no exista ese encabezado.

## Área privada del cliente

- `POST /api/v1/cliente/registro` y `POST /api/v1/cliente/login`: crear cuenta e iniciar sesión.
- `GET/PATCH /api/v1/cliente/perfil`: consultar o editar el perfil autenticado.
- `GET/POST /api/v1/cliente/mis-registros`: consultar o crear denuncias propias.
- `GET /api/v1/cliente/mis-registros/{id}`: ver el detalle de una denuncia propia.
- `DELETE /api/v1/cliente/mis-registros/{id}`: cancelar una denuncia propia mediante baja lógica.
- `POST /api/v1/cliente/logout`: revocar el token actual.

El token se conserva solo en `sessionStorage` y el interceptor lo agrega a las
rutas privadas. Registro/login y los endpoints públicos no reciben
`Authorization`. `/mi-cuenta`, `/perfil` y `/mis-registros` redirigen al login
si no hay sesión. Los usuarios pueden crear y consultar sus registros; las
cancelaciones retiran el registro de la lista mediante baja lógica.

## Actividad 5.7: selecciones temporales

El catálogo de este sistema contiene áreas de atención, no productos vendibles:
no existen precios, inventario ni una API de agenda. Por ello, las funciones
equivalentes son:

- **Mi selección:** guarda IDs de categorías y una cantidad informativa de 1 a 5
  personas interesadas por área. Muestra el total de personas, no un subtotal
  monetario.
- **Mis intereses:** lista temporal de categorías favoritas, con fecha de
  agregado.
- **Apartados:** preferencia temporal de área, fecha futura y horario. No
  consulta disponibilidad real ni confirma una cita.

Estos datos se guardan en `sessionStorage` bajo
`observatorio.public.selection.v1`, separados del token de cliente. Solo se
almacenan IDs y campos mínimos de selección; los nombres y descripciones se
recuperan del catálogo REST al cargar la página. Los datos sobreviven a recargas
en la misma pestaña, pero se eliminan al cerrarla. Se pueden quitar elementos,
ajustar la cantidad de personas, vaciar la selección y eliminar preferencias.
Una futura agenda real requeriría persistir las solicitudes y disponibilidad en
Laravel; una selección permanente podría asociarse a una cuenta autenticada.

## Producción

Define `VITE_PUBLIC_API_URL` con la URL accesible del catálogo y
`VITE_API_BASE_URL` con la raíz `/api/v1` para autenticación y operaciones
privadas. Configura CORS en el backend con el origen donde se publique esta
aplicación. Las ilustraciones del catálogo se generan en el cliente porque las
categorías actuales no almacenan imágenes; no se exponen las evidencias privadas
de denuncias.
