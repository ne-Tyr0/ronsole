// How many streets you have kept quiet.
export default () => {
  const n = Object.keys(JSON.parse(localStorage.getItem('chismis'))?.got || {}).length;
  return n ? `${n} quiet street${n > 1 ? 's' : ''}` : '';
};
