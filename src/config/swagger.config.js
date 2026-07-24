const packageJson = require("../../package.json")

const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Backend Ledger API",
      version: packageJson.version,
      description: "A double-entry ledger backend with idempotent transfers, immutable ledger entries, and race-condition-safe concurrent transactions.",
    },
    servers: [
    process.env.NODE_ENV === "production"
      ? {
          url: "https://backend-ledger-system.onrender.com/",
          description: "Production server",
        }
      : {
          url: `http://localhost:${process.env.PORT || 8080}`,
          description: "Local development server",
        }
      ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT"
        }
      }
    }
  },
  apis: ["./src/routes/*.js"]
}

module.exports = swaggerOptions;
