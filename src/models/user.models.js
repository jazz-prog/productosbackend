import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        trim: true,
        unique: true,
    },
    password: {
        type: String,
        required: true,
    },
    role: { //Asocia el ObjectId del rol asignado a un usuario
        ref: 'Role',
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    },
});

export default mongoose.model('User', userSchema);
