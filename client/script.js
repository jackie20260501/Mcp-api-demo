document.getElementById('searchBtn').addEventListener('click', function() {
    const name = document.getElementById('usernameInput').value;
    const selectedMode = document.querySelector('input[name="apiMode"]:checked').value;
    const useMcpProxy = selectedMode === 'mcp';

    const endpoint = useMcpProxy
        ? 'http://localhost:3000/api/profile-via-mcp'
        : 'http://localhost:3000/api/profile';

    fetch(`${endpoint}?name=${encodeURIComponent(name)}`)
        .then(response => response.json())
        .then(res => {
            const resultDiv = document.getElementById('profileResult');
            if (res.success) {
                resultDiv.innerHTML = `
                    <h3>Query Result (${useMcpProxy ? 'MCP Proxy' : 'Direct API'}):</h3>
                    <p>Name: ${res.data.name}</p>
                    <p>Age: ${res.data.age}</p>
                    <p>Bio: ${res.data.bio}</p>
                `;
            } else {
                resultDiv.innerHTML = `<p style="color:red;">${res.message || 'Profile not found'}</p>`;
            }
        })
        .catch(err => {
            console.error('Request failed:', err);
            document.getElementById('profileResult').innerHTML = '<p style="color:red;">Request failed</p>';
        });
});
