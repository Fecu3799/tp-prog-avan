export function makeError(msg, status) {
    const err = new Error(msg);
    err.status = status;
    throw err;
}