import { MongoClient } from 'mongodb';
import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATE_MAP: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersRegistered = false;
let isMongoClientConnected = false;

export const mongoClient = new MongoClient(env.MONGODB_URI, {
  serverSelectionTimeoutMS: 5000,
  connectTimeoutMS: 10_000,
  socketTimeoutMS: 45_000,
  maxPoolSize: 20,
  minPoolSize: 2,
});

export const getMongoDb = () => mongoClient.db();

export const connectDatabase = async (): Promise<void> => {
  if (!listenersRegistered) {
    mongoose.connection.on('error', (error) => {
      console.error('❌ MongoDB connection error:', error.message);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ MongoDB disconnected');
    });

    listenersRegistered = true;
  }

  try {
    if (!isMongoClientConnected) {
      await mongoClient.connect();
      isMongoClientConnected = true;
    }

    const connection = await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10_000,
      socketTimeoutMS: 45_000,
      maxPoolSize: 20,
      minPoolSize: 2,
    });
    console.log(
      `✅ MongoDB connected: ${connection.connection.host}/${connection.connection.name}`
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Failed to connect to MongoDB:', message);
    throw error;
  }
};

export const disconnectDatabase = async (): Promise<void> => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }

  if (isMongoClientConnected) {
    await mongoClient.close();
    isMongoClientConnected = false;
  }

  console.log('🔌 MongoDB connections closed');
};

export const getDatabaseStatus = () => {
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    readyState,
    state: READY_STATE_MAP[readyState] ?? 'unknown',
  };
};
