import api from "../../api/axios";

const BASE_URL = "/api/organizational-levels";

const getActiveLevels = () => api.get(BASE_URL);

const organizationalLevelService = { getActiveLevels };
export default organizationalLevelService;
