import axios from 'axios';

const isMongoId = (val) => typeof val === 'string' && /^[a-fA-F0-9]{24}$/.test(val.trim());

const cleanId = (val) => {
    if (!val) return '';
    return String(val).trim().replace(/^id[\s%20_.-]*/i, '').trim();
};

const buildCleanParams = (filters = {}) => {
    const params = new URLSearchParams();
    if (!filters || typeof filters !== 'object') return params;

    ['academicYearId', 'programId', 'programSubCycleId', 'standardId', 'criteriaId'].forEach(key => {
        const val = filters[key];
        if (isMongoId(val)) {
            params.append(key, val.trim());
        }
    });

    return params;
};

export const publicEvidenceAPI = {
    getById: async (id, filters = {}) => {
        const sanitizedId = cleanId(id);
        const params = buildCleanParams(filters);
        const suffix = params.toString();

        try {
            const response = await axios.get(`/api/public/evidences/id/${sanitizedId}${suffix ? `?${suffix}` : ''}`);
            return response.data;
        } catch (error) {
            // Nếu 400 Bad Request và có kèm query param, thử lại request không có query
            if (error.response?.status === 400 && suffix) {
                try {
                    const fallbackResponse = await axios.get(`/api/public/evidences/id/${sanitizedId}`);
                    return fallbackResponse.data;
                } catch (fallbackError) {
                    throw fallbackError;
                }
            }
            throw error;
        }
    },

    getByCode: async (code, filters = {}) => {
        const cleanCode = String(code || '').trim();
        const params = buildCleanParams(filters);
        const suffix = params.toString();

        try {
            const response = await axios.get(`/api/public/evidences/${encodeURIComponent(cleanCode)}${suffix ? `?${suffix}` : ''}`);
            return response.data;
        } catch (error) {
            if (error.response?.status === 400 && suffix) {
                try {
                    const fallbackResponse = await axios.get(`/api/public/evidences/${encodeURIComponent(cleanCode)}`);
                    return fallbackResponse.data;
                } catch (fallbackError) {
                    throw fallbackError;
                }
            }
            throw error;
        }
    },

    getHierarchy: async () => {
        try {
            const response = await axios.get(`/api/public/evidences/hierarchy`);
            return response.data;
        } catch (error) {
            throw error;
        }
    },

    getEvidencesByHierarchy: async (filters = {}) => {
        try {
            const params = buildCleanParams(filters);
            const suffix = params.toString();
            const response = await axios.get(`/api/public/evidences/hierarchy/search${suffix ? `?${suffix}` : ''}`);
            return response.data;
        } catch (error) {
            throw error;
        }
    }
};

export default publicEvidenceAPI;