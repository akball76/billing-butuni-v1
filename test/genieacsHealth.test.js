const test = require('node:test');
const assert = require('node:assert/strict');
const probe = require('../services/genieacsHealth');

function check(get) {
  return probe({getACSServer: id => id === 'legacy' && {url:'http://localhost:17557'},
    createAxiosInstance: () => ({get})});
}
test('GenieACS empty inventory is reachable', async () => {
  const result = await check(async () => ({data: [], headers: {total:'0'}}));
  assert.equal(result.success, true);
  assert.equal(result.deviceCount, 0);
});
test('GenieACS returns full count from limited probe', async () => {
  const result = await check(async (url, options) => {
    assert.equal(url, '/devices');
    assert.equal(options.maxRedirects, 0);
    assert.deepEqual(options.params, {limit:1, projection:'_id'});
    return {data:[{_id:'test'}], headers:{total:'82'}};
  });
  assert.equal(result.deviceCount, 82);
});
test('GenieACS rejects HTML, connection failures and denied access without leaking credentials', async () => {
  for (const get of [async () => ({data:'<html>'}), async () => { throw Error('secret'); },
    async () => { throw {response:{status:401}, message:'secret'}; }]) {
    const result = await check(get);
    assert.equal(result.success,false);
    assert.doesNotMatch(result.message,/secret/);
  }
});
