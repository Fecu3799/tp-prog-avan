app-turnos

# API de Turnos de Inspección Vehicular

TP integrador de **Técnicas Avanzadas de Programación**. Se desarrolla una **API REST** en Node.js + Express con MongoDB para gestionar turnos de inspección, disponibilidad de agenda y chequeos registrados por inspectores.

## La API permite
  - Registrar propietarios y sus vehículos.
  - Solicitar turnos (slots de 60 min entre 08:00–14:00, lunes a viernes).
  - Consultar disponibilidad diaria sin solapamientos.
  - Gestionar turnos por inspectores (confirmar, rechazar, cancelar, listar).
  - Registrar chequeos técnicos (8 puntos, puntajes 1..10, reglas de aprobación).

## Alcance (MVP)
  - **Auth**: login de inspectores vía JWT (rol requerido para acciones administrativas).
  - **Propietarios/Vehículos**: alta básica y consultas por matrícula.
  - **Turnos**: creación en estado `SOLICITADO` + transiciones `CONFIRMADO`, `RECHAZADO`, `CANCELADO`, `COMPLETADO`.
  - **Disponibilidad**: cálculo de slots libres/ocupados (08:00..13:00) respetando fechas futuras y hora en punto.
  - **Chequeos**: registro único por turno confirmado, con estado `SEGURO`/`RECHAZADO` según reglas de puntaje.
  - **Tests**: unitarios (servicios) e integración (endpoints principales) con Mongo en memoria.

## Criterios de calidad
  - Versionado en `/api/v1/`.
  - Validaciones y errores consistentes (códigos HTTP claros).
  - Logs + request-id para seguimiento básico.
  - Tests unitarios e integrales para turnos, disponibilidad y chequeos.

# CÓMO INSTALAR Y CORRER EL PROYECTO

## Requisitos
  - Node.js LTS (18.x o 20.x recomendado).
  - npm 9+.
  - MongoDB Atlas o instancia local (setear `MONGODB_URI`).

## Clonar el repo
  - `git clone <URL-del-repo>`
  - `cd app-turnos`

## Variables de entorno
Copiar el `.env` en la raíz con:
```
MONGODB_URI=<mongodb+srv://...>
PORT=3000
JWT_SECRET=<cadena-secreta>
```

## Instalar dependencias
  - `npm ci`

## Correr en desarrollo
  - Asegurarse de tener el puerto `3000` disponible.
  - `npm run dev`
  - El servidor arranca y se conecta a Mongo usando `MONGODB_URI`.

## Correr en producción simple
  - `npm run start`

## Tests
  - Unitarios: `npm run test:unit`
  - Integración (usa mongodb-memory-server): `npm run test:int`
  - Todos: `npm test`

# PROBAR LA API

## Públicos (sin auth)

### Ping
  - `curl http://localhost:3000/api/v1/ping`

### Alta de propietario
  - ```
    curl -X POST http://localhost:3000/api/v1/propietarios \
      -H "Content-Type: application/json" \
      -d '{"nombre":"Juan","apellido":"Pérez","email":"juan@mail.com","telefono":"11-22223333"}'
    ```

### Alta de vehículo
  - ```
    curl -X POST http://localhost:3000/api/v1/vehiculos \
      -H "Content-Type: application/json" \
      -d '{"matricula":"AA 123 BB","marca":"Ford","modelo":"Fiesta","anio":2015,"propietarioId":"<ID_PROP>"}'
    ```

### Consultar vehículo por matrícula
  - `curl http://localhost:3000/api/v1/vehiculos/AA123BB`

### Solicitar turno (estado SOLICITADO)
  - ```
    curl -X POST http://localhost:3000/api/v1/turnos \
      -H "Content-Type: application/json" \
      -d '{"fechaHora":"09/11/40 10:00","vehiculoId":"<ID_VEH>"}'
    ```

### Disponibilidad diaria
  - Slots de 08:00 a 13:00 (hora exacta) con estado `LIBRE/OCUPADO`.
  - `curl "http://localhost:3000/api/v1/disponibilidad?fecha=09/11/40"`

## Inspector (requiere token JWT)

### Login inspector
  - ```
    curl -X POST http://localhost:3000/api/v1/auth/login \
      -H "Content-Type: application/json" \
      -d '{"email":"inspector@mail.com","password":"secret"}'
    ```
  - Respuesta: `{ "token": "<JWT>" }`
  - Usar en el header: `Authorization: Bearer <JWT>`

### Listar turnos
  - `curl -H "Authorization: Bearer <JWT>" http://localhost:3000/api/v1/turnos`

### Confirmar / Rechazar / Cancelar turno
  - Confirmar:
    - `curl -X PATCH http://localhost:3000/api/v1/turnos/<id>/confirmar -H "Authorization: Bearer <JWT>"`
  - Rechazar:
    - `curl -X PATCH http://localhost:3000/api/v1/turnos/<id>/rechazar -H "Authorization: Bearer <JWT>"`
  - Cancelar (solo SOLICITADO/CONFIRMADO):
    - `curl -X PATCH http://localhost:3000/api/v1/turnos/<id>/cancelar -H "Authorization: Bearer <JWT>"`

### Registrar chequeo (turno CONFIRMADO)
  - ```
    curl -X POST http://localhost:3000/api/v1/chequeos \
      -H "Authorization: Bearer <JWT>" \
      -H "Content-Type: application/json" \
      -d '{
            "turnoId":"<ID_TURNO>",
            "observaciones":"Frenos en orden",
            "detalle":[
              {"punto":1,"puntaje":5},
              {"punto":2,"puntaje":6},
              {"punto":3,"puntaje":7},
              {"punto":4,"puntaje":8},
              {"punto":5,"puntaje":5},
              {"punto":6,"puntaje":6},
              {"punto":7,"puntaje":7},
              {"punto":8,"puntaje":6}
            ]
          }'
    ```

### Consultar chequeo por turno
  - `curl -H "Authorization: Bearer <JWT>" http://localhost:3000/api/v1/chequeos/<turnoId>`

## Semilla de inspector (opcional)
  - Ejecutar `node seed-inspector.js` para crear un inspector inicial (ver credenciales impresas en consola).

# Build / Deploy simple
  - No se requiere build adicional (ESM soportado nativamente). Para desplegar, instalar dependencias y correr `npm run start` con variables de entorno configuradas.
