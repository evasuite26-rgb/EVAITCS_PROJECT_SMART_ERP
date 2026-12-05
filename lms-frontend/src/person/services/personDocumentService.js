import api from "../../api/axios";

const BASE_URL = "/api/person-documents";

const uploadDocument = (personId, documentData) =>
    api.post(`${BASE_URL}/person/${personId}`, documentData);

const getDocuments = (personId) =>
    api.get(`${BASE_URL}/person/${personId}`);

const uploadMyDocument = (documentType, file) => {
    const formData = new FormData();
    formData.append("documentType", documentType);
    formData.append("file", file);
    return api.post(`${BASE_URL}/me`, formData);
};

const getMyDocuments = () => api.get(`${BASE_URL}/me`);

const updateDocument = (documentId, documentData) =>
    api.put(`${BASE_URL}/${documentId}`, documentData);

const deleteDocument = (documentId) =>
    api.delete(`${BASE_URL}/${documentId}`);

export default { uploadDocument, getDocuments, uploadMyDocument, getMyDocuments, updateDocument, deleteDocument };
