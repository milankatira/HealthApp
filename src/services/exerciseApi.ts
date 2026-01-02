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
    const response = await exerciseApi.get('/list/equipment');
    return response.data || [];
  } catch (error) {
    throw error;
  }
};

export const getBodyPartList = async () => {
  try {
    const response = await exerciseApi.get('/exercises/bodyPartList');
    return response.data || [];
  } catch (error) {
    throw error;
  }
};

export const getExercisesByBodyPart = async (bodyPart: string) => {
  try {
    const response = await exerciseApi.get(`/exercises/bodyPart/${bodyPart}`);
    return response.data || [];
  } catch (error) {
    throw error;
  }
};

export const getExerciseById = async (id: string) => {
  try {
    const response = await exerciseApi.get(`/exercises/exercise/${id}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getExerciseImageSource = (id: string, resolution = '360') => {
  return {
    uri: `https://${EXERCISE_API_HOST}/image?resolution=${resolution}&exerciseId=${id}&.gif`,
    headers: {
      'x-rapidapi-key': EXERCISE_API_KEY,
      'x-rapidapi-host': EXERCISE_API_HOST,
      accept: 'image/gif',
    },
  };
};

export const getExerciseImage = (id: string, resolution = '720') => {
  return `https://${EXERCISE_API_HOST}/image?exerciseId=${id}&resolution=${resolution}`;
};

export const searchYouTubeVideos = async (query: string) => {
  try {
    const response = await youtubeApi.get('/search', {
      params: {query},
    });
    return response.data?.contents || [];
  } catch (error) {
    return [];
  }
};

export const getExercisesByEquipment = async (equipment: string) => {
  try {
    const response = await exerciseApi.get(`/exercises/equipment/${equipment}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getAllExercises = async (limit = 20) => {
  try {
    const response = await exerciseApi.get('/exercises', {
      params: {limit},
    });
    return response.data || [];
  } catch (error) {
    throw error;
  }
};

export default exerciseApi;
