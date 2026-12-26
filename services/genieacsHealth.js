// Probe only the saved external NBI. The inventory aggregator masks outages as [].
module.exports = async function checkGenieACS(acs = require('../config/genieacs')) {
  try {
    const server = acs.getACSServer('legacy');
    if (!server || server.url === 'local') {
      return { success: false, message: 'URL GenieACS eksternal belum diatur.' };
    }
    const { data, headers } = await acs.createAxiosInstance(server).get('/devices', {
      params: { limit: 1, projection: '_id' },
      timeout: 5000, maxRedirects: 0, maxContentLength: 65536
    });
    if (!Array.isArray(data) || data.some(device => typeof device?._id !== 'string')) {
      return { success: false, message: 'Respons tidak sesuai. Periksa port API NBI GenieACS.' };
    }
    const result = { success: true, message: 'API GenieACS eksternal terhubung.' };
    const total = headers?.total;
    if (/^\d+$/.test(total) && Number(total) >= data.length) result.deviceCount = Number(total);
    else if (!data.length) result.deviceCount = 0;
    return result;
  } catch (err) {
    const denied = [401, 403].includes(err.response?.status);
    return { success: false, message: denied ? 'Akses ditolak. Periksa kredensial API.' :
      'API GenieACS tidak merespons dengan benar. Periksa URL, port dan layanan NBI.' };
  }
};
