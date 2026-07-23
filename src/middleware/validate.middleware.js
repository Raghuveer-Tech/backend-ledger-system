const { ZodError } = require("zod");

function validate(schema) {
    return (req, res, next) => {
        try {
            req.body = schema.parse(req.body);
            return next();
        } catch (error) {
            if (error instanceof ZodError) {
                return res.status(400).json({
                    message: error.errors.map((err) => err.message).join(", "),
                    status: "fail"
                });
            }
            return next(error);
        }
    };
}

module.exports = validate;
