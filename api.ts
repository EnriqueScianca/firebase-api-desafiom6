import { firestore, rtdb } from './db'
import express, { request, Request, Response } from 'express'
import cors from 'cors'
import { nanoid } from 'nanoid'
import firebase from 'firebase/compat/app'
import {DataSnapshot, ref} from "firebase/database"


const app = express()
const port  = 3000

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cors())



const userCollection = firestore.collection('users')
const roomsCollection = firestore.collection('rooms')

// SIGNUP
/*
* * signup crea un usuario nuevo con email y nombre 
*/

app.post('/signup', (req: Request , res: Response) => {
    const email = req.body.email
    const nombre = req.body.nombre
    userCollection
    .where('email', '==', email)
    .get()
    .then(searchResponse => {
        if(searchResponse.empty) {
            userCollection
            .add({
                email,
                nombre
            })
            .then(newUserRef => {
                res.json({
                    id: newUserRef.id,
                    newUser: true
                })
            })
        } else {
            // res.status(400).json({
            //     message: 'El usuario ya existe'
            // })
            return res.status(200).json({
                id: searchResponse.docs[0].id
            })
        }
    })
})


//AUTH 
/*
* * Auth verifica si existe un usuario con un email en especifico
*/
 
app.post('/auth', (req: Request, res: Response) => {
    const {email} = req.body
    userCollection
    .where('email', '==', email)
    .get()
    .then(searchResponse => {
        if(searchResponse.empty){
            res.status(404).json({
                message: 'El email es incorrecto o debe registrarse'
            })
        } else {
            res.json({
                id: searchResponse.docs[0].id,
                message: 'Usuario existente'
            })
        }
    })
})


//ROOMS 
/*
* * Rooms crea una sala nueva con un id corto
*/

app.post('/rooms', (req: Request, res: Response) => {
    const {userId} = req.body
    userCollection
    .doc(userId.toString())
    .get()
    .then(doc => {
        if(doc.exists){
            const roomRef = rtdb.ref('rooms/' + nanoid())

            roomRef
            .set({
                roomId: roomRef.key,
                owner: userId
            })
            .then( () => {
                const roomLongId = roomRef.key
                const roomId = 1000 + Math.floor(Math.random()* 999)

                roomsCollection
                .doc(roomId.toString())
                .set({
                    rtdbRoomId: roomLongId,
                    // play1: "",
                    // play2: ""
                })
                .then(() => {
                    res.json({
                        id: roomId.toString()
                    })
                })
            })
        }else{
            res.status(401).json({
                  mesage: 'El usuario no existe'
            })
        }
    })
})


// En el roomId se debe usar el roomId corto

app.get("/rooms/:roomId", (req, res) => {
    // const userId =  req.query.userId as string
    // const roomId = req.params.roomId as string
    const userId = req.body.userId as string
    const roomId = req.body.roomId as string

    if (!userId || !roomId) {
        return res.status(400).json({
            message: "userId y roomId son requeridos"
        })
    }

    userCollection
        .doc(userId)
        .get()
        .then((doc) => {
            if(doc.exists){
                roomsCollection
                .doc(roomId)
                .get()
                .then(snap => {
                    if (snap.exists) {
                        const data = snap.data()
                        res.json(data)
                    } else {
                        res.status(404).json({
                            message: "La sala no existe"
                        })
                    }
                })
                .catch(error => {
                    res.status(500).json({
                        message: "Error al obtener la sala",
                        error: error.message
                    })
                })
            } else {
                 res.status(401).json({
                    message: "Usuario no existe"
                 })
            }
        })
        .catch(error => {
            res.status(500).json({
                message: "Error al verificar usuario",
                error: error.message
            })
        })
})

// app.post("/play", (req, res) => {
// const {userId, roomId, results, choice, nombre, online, start} = req.body

// if(!roomId){
//    return res.status(400).json({
//     message: "Se requiere roomId"
//    })
// }
// //Recibo los datos de una room especifica que paso por postman
// const roomRef = rtdb.ref(`rooms/${roomId}`)
// roomRef.once("value")
// .then((snapshot) => {
//     res.json(snapshot.val())
// })


// roomRef.once("value")
// .then((snapshot) => {
//     if(!snapshot.exists){
//         return res.status(400).json({
//             message: "La room no existe"
//         })
//     }
// })

// roomRef.once("value")
// .then((snapshot) =>{
//      res.json({
//         ...req.body
//      })
// })

// // const roomCurrentGameRef = rtdb.ref("room/" +  + "/currentGame")
// })


app.post("/play", (req, res) => {
    const {userId, roomId, choice, name, online, start} = req.body


    // Valida que este recibiendo todos los datos
    if (!userId || !roomId || !choice || !name) {
        return res.status(400).json({
        message: "Faltan datos obligatorios"
        });
    }

    const  playerRef = rtdb.ref(`rooms/${roomId}/currentGame/${userId}`)

    // Guarda la jugada

    playerRef.set({
        choice, 
        name, 
        online, 
        start
    })
    .then(() => {
        res.json({
            message: "Jugada guardada correctamente"
        })
    })
    .catch((err) => {
        console.log(err)
        res.status(500).json({
            message: "Error al guardar la jugada"
        })

    })


})



app.listen(port, () => {
    console.log(`Iniciado en http://localhost:${port}`)
})