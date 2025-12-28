import axios from 'axios';

const EXERCISE_API_KEY = '931d381d6amsh8e51610bc31ce58p1b4d51jsn6c9311055d68';
const EXERCISE_API_HOST = 'exercisedb.p.rapidapi.com';

const YOUTUBE_API_KEY = 'f0021db587msh781fb1cbef39856p11c183jsn45521d5d1c85';
const YOUTUBE_API_HOST = 'youtube-search-and-download.p.rapidapi.com';

const exerciseApi = axios.create({
  baseURL: `https://${EXERCISE_API_HOST}`,
  headers: {
    'x-rapidapi-key': EXERCISE_API_KEY,
    'x-rapidapi-host': EXERCISE_API_HOST,
  },
});

const youtubeApi = axios.create({
  baseURL: `https://${YOUTUBE_API_HOST}`,
  headers: {
    'x-rapidapi-key': YOUTUBE_API_KEY,
    'x-rapidapi-host': YOUTUBE_API_HOST,
  },
});

export const getEquipmentList = async () => {
    try {
        console.log('Fetching equipment list...');
        const response = await exerciseApi.get('/list/equipment');
        console.log('Equipment list fetch success:', response.data?.length, 'items');
        return response.data || [];
    } catch (error) {
        console.error('Error fetching equipment list:', error);
        throw error;
    }
};

export const getBodyPartList = async () => {
    try {
        console.log('Fetching body part list...');
        const response = await exerciseApi.get('/exercises/bodyPartList');
        console.log('Body part list fetch success:', response.data?.length, 'items');
        return response.data || [];
    } catch (error) {
        console.error('Error fetching body part list:', error);
        throw error;
    }
};

export const getExercisesByBodyPart = async (bodyPart: string) => {
    try {
        console.log(`Fetching exercises for body part: ${bodyPart}`);
        const response = await exerciseApi.get(`/exercises/bodyPart/${bodyPart}`);
        console.log(`Exercises for ${bodyPart} fetch success:`, response.data?.length, 'items');
        return response.data || [];
    } catch (error) {
        console.error(`Error fetching exercises for ${bodyPart}:`, error);
        throw error;
    }
};

export const getExerciseById = async (id: string) => {
    try {
        console.log(`Fetching exercise details for ID: ${id}`);
        const response = await exerciseApi.get(`/exercises/exercise/${id}`);
        console.log(`Exercise ${id} fetch success`);
        return response.data;
    } catch (error) {
        console.error(`Error fetching exercise ${id}:`, error);
        throw error;
    }
};

export const getExerciseImageSource = (id: string, resolution = '360') => {
    return {
        // Appending .gif at the end of the path hint to force Fresco's GIF decoder
        uri: `https://${EXERCISE_API_HOST}/image?resolution=${resolution}&exerciseId=${id}&.gif`,
        headers: {
            'x-rapidapi-key': EXERCISE_API_KEY,
            'x-rapidapi-host': EXERCISE_API_HOST,
            'accept': 'image/gif', // Prioritize GIF for animation support
        }
    };
};

export const getExerciseImage = (id: string, resolution = '720') => {
    return `https://${EXERCISE_API_HOST}/image?exerciseId=${id}&resolution=${resolution}`;
};

export const searchYouTubeVideos = async (query: string) => {
    try {
        console.log(`Searching YouTube for: ${query}`);
        const response = await youtubeApi.get('/search', {
            params: { query },
        });
        console.log('YouTube search success:', response.data?.contents?.length || 0, 'results');
        return response.data?.contents || [];
    } catch (error) {
        console.error('Error searching YouTube videos:', error);
        return [];
    }
};

export const getExercisesByEquipment = async (equipment: string) => {
  try {
    const response = await exerciseApi.get(`/exercises/equipment/${equipment}`);
    return response.data;
  } catch (error) {
    console.error(`Error fetching exercises for ${equipment}:`, error);
    throw error;
  }
};

export const getAllExercises = async (limit = 20) => {
  try {
    console.log('Fetching all exercises with limit:', limit);
    const response = await exerciseApi.get('/exercises', {
      params: { limit },
    });
    console.log('Exercises fetch success:', response.data?.length, 'items');
    return response.data || [];
  } catch (error) {
    console.error('Error fetching all exercises:', error);
    throw error;
  }
};

export default exerciseApi;
