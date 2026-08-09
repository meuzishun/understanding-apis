/* The entry points. Each stage names which of these it has grown. */

const FLOWS = [
  { id:'single', tab:'GET /users/:id',  title:'Read one user',
    request:'GET /users/42' },
  { id:'list',   tab:'GET /users?…',    title:'Read a collection',
    request:'GET /users?status=active&sort=-createdAt&limit=20&fields=id,name&include=orders' },
  { id:'create', tab:'POST /users',     title:'Create a user',
    request:'POST /users   {"email":"ada@example.com","name":"Ada"}' },
  { id:'worker', tab:'Queue worker',    title:'The other front door',
    request:'MESSAGE user.created   {"userId":42,"traceId":"c1f9…"}' },
  { id:'cross',  tab:'Cross-cutting',   title:'Things with no single call site',
    request:'(no request — these hold for every request)' },
];


export { FLOWS };
