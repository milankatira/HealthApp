import axios from 'axios';

const RAPID_API_KEY = '931d381d6amsh8e51610bc31ce58p1b4d51jsn6c9311055d68';
const RAPID_API_HOST = 'exercisedb.p.rapidapi.com';

const exerciseApi = axios.create({
  baseURL: `https://${RAPID_API_HOST}`,
  headers: {
    'x-rapidapi-key': RAPID_API_KEY,
    'x-rapidapi-host': RAPID_API_HOST,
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
