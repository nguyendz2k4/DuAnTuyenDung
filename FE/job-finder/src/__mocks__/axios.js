const mockAxiosInstance = {
    get: () => Promise.resolve({ data: [], pagination: { totalPages: 1 } }),
    post: () => Promise.resolve({ data: {}, status: 200 }),
    put: () => Promise.resolve({ data: {}, status: 200 }),
    delete: () => Promise.resolve({ data: {}, status: 200 }),
    interceptors: {
        request: { use: () => {}, eject: () => {} },
        response: { use: () => {}, eject: () => {} },
    },
    defaults: { headers: { common: {} } },
};

const mockAxios = {
    ...mockAxiosInstance,
    create: () => mockAxiosInstance,
};

export default mockAxios;
