const mongoose = require("mongoose")
const bcrypt = require("bcryptjs")

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [true, 'Email address is required'],
        unique: [true, "Email already exists."],
        lowercase: true,
        trim: true,
        set: (v) => v ? v.replace(/\s+/g, '') : v,
        match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,})+$/, 'Please fill a valid email address']
    },
    name: {
        type: String,
        required: [true, "Name is required for creating an account"]
    },
    password: {
        type: String,
        required: [true, "Password is required for creating an account"],
        minlength: [8, "password should contain at least 8 characters"],
        set: (v) => v ? v.replace(/\s+/g, '') : v,
        select: false
    },
    systemUser: {
        type: Boolean,
        default: false,
        immutable: true,
        select: false
    }
}, {
    timestamps: true
})

userSchema.pre("save", async function () {
    if (!this.isModified("password")) {
        return
    }

    const hash = await bcrypt.hash(this.password, 10)

    this.password = hash

    return
})

userSchema.methods.comparePassword = async function (password) {

    return await bcrypt.compare(password, this.password);

}

const userModel = mongoose.model("user", userSchema);

module.exports = userModel;