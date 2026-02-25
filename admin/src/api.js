const { apiUrl, nonce } = window.quizMakerData || { apiUrl: '', nonce: '' };

const parseResponse = async (response) => {
    const contentType = response.headers.get('Content-Type') || '';
    if (!response.ok) {
        if (contentType.includes('application/json')) {
            const error = await response.json();
            throw new Error(error.message || `API error: ${response.status}`);
        } else {
            // Server returned HTML (e.g. security plugin block page, WP error)
            throw new Error(
                `API request failed with status ${response.status}. ` +
                `This may be caused by a security plugin blocking REST API requests, ` +
                `or the user does not have administrator permissions on this site.`
            );
        }
    }
    return response.json();
};

const api = {
    get: async (endpoint) => {
        const response = await fetch(`${apiUrl}${endpoint}`, {
            headers: {
                'X-WP-Nonce': nonce
            }
        });
        return parseResponse(response);
    },
    post: async (endpoint, data) => {
        const response = await fetch(`${apiUrl}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-WP-Nonce': nonce
            },
            body: JSON.stringify(data)
        });
        return parseResponse(response);
    },
    put: async (endpoint, data) => {
        const response = await fetch(`${apiUrl}${endpoint}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-WP-Nonce': nonce
            },
            body: JSON.stringify(data)
        });
        return parseResponse(response);
    },
    delete: async (endpoint) => {
        const response = await fetch(`${apiUrl}${endpoint}`, {
            method: 'DELETE',
            headers: {
                'X-WP-Nonce': nonce
            }
        });
        return parseResponse(response);
    }
};

export default api;
