type Fn = (resole: (value: any) => void, reject: (reason: any) => void) => void

enum Status {
  PENDING = 'pending',
  FULFILLED = 'fulfilled',
  REJECTED = 'rejected'
}

type Resolve<T> = (value: T | PromiseLike<T>) => void
type Reject = (reason?: any) => void;

function isPromise(value: any): value is PromiseLike<any> {
  return value instanceof Promise2025 || (typeof value === 'object' && value !== null && typeof value.then === 'function')
}

class Promise2025<T> {
  constructor(fn: Fn) {
    // 设置默认
    this.promiseState = Status.PENDING
    this.onFulfilled = []
    this.onRejected = []
    try {
      fn(this._resolve.bind(this), this._reject.bind(this))
    } catch (error) {
      this._reject(error)
    }
  }

  promiseState: Status
  promiseResult: T
  onFulfilled: Resolve<T>[] = []
  onRejected: Reject[] = []

  _resolve(value: T) {
    // resolve 后，如果为 pending 就变为 fulfilled，不为 pending 就不变（不可逆转）
    if (this.promiseState === Status.PENDING) {
      this.promiseState = Status.FULFILLED
      this.promiseResult = value
        this.onFulfilled.forEach(fn => fn(value))
    }
  }

  _reject(reason: any) {
    // reject 后，如果为 pending 就变为 rejected，不为 pending 就不变（不可逆转）
    if (this.promiseState === Status.PENDING) {
      this.promiseState = Status.REJECTED
      this.promiseResult = reason
      // queueMicrotask(() => {
        this.onRejected.forEach(fn => fn(reason))
      // })
    }
  }

  then(onFulfilled?: (value: T) => T | PromiseLike<T>, onRejected?: (reason: any) => any): any {
    const promise = new Promise2025<T>(async (resolve, reject) => { 
      if (this.promiseState === Status.PENDING) {
        this.onFulfilled.push(() => {
          queueMicrotask(() => {
            try {
              if (typeof onFulfilled !== 'function') {
                resolve(this.promiseResult)
              } else {
                const x = onFulfilled(this.promiseResult)
                resolvePromise(promise, x, resolve, reject)
              }
            } catch (e) {
              reject(e)
            }
          })
        })
        this.onRejected.push(() => {
          queueMicrotask(() => {
            try {
              if (typeof onRejected !== 'function') {
                reject(this.promiseResult)
              } else {
                const x = onRejected(this.promiseResult)
                resolvePromise(promise, x, resolve, reject)
              }
            } catch (e) {
              reject(e)
            }
          })
        })
      }
      if (this.promiseState === Status.FULFILLED) {
        queueMicrotask(() => {
          try {
            if (typeof onFulfilled !== 'function') {
              resolve(this.promiseResult)
            } else {
              const x = onFulfilled(this.promiseResult)
              resolvePromise(promise, x, resolve, reject)
            }
          } catch (e) {
            reject(e)
          }
        })
      }
      if (this.promiseState === Status.REJECTED) {
        queueMicrotask(() => {
          try {
            if (typeof onRejected !== 'function') {
              reject(this.promiseResult)
            } else {
              const x = onRejected(this.promiseResult)
              resolvePromise(promise, x, resolve, reject)
            }
          } catch (e) {
            reject(e)
          }
        })
      }
    });

    return promise
  }

  all(promises: PromiseLike<any>[]) {
    return new Promise((resolve, reject) => {
      if (promises.length === 0) {
        resolve([]);
        return;
      }

      const results = new Array(promises.length);
      let count = 0;

      promises.forEach((p, i) => {
        Promise.resolve(p)
          .then(value => {
            results[i] = value;
            count++;
            if (count === promises.length) {
              resolve(results);
            }
          })
          .catch(reject); // 有一个失败就直接 reject
      });
    });
  }


  any(promises: PromiseLike<any>[]) {
    return new Promise((resolve, reject) => {
      if (promises.length === 0) {
        reject(new AggregateError([], 'All promises were rejected'));
        return;
      }

      let count = 0;
      const errors = new Array(promises.length);

      promises.forEach((p, i) => {
        Promise.resolve(p)
          .then(resolve)
          .catch(err => {
            errors[i] = err;
            count++;
            if (count === promises.length) {
              reject(new AggregateError(errors, 'All promises were rejected'));
            }
          });
      });
    });
  }

  race(promises: PromiseLike<T>[]) {
    return new Promise((resolve, reject) => {
      if (promises.length === 0) return; // 永远 pending
      for (const p of promises) {
        Promise.resolve(p).then(resolve, reject);
      }
    });
  }

  allSettled(promises: PromiseLike<any>[]) {
    return new Promise((resolve) => {
      const result = new Array(promises.length);
      let count = 0;

      promises.forEach((p, i) => {
        Promise.resolve(p)
          .then(value => {
            result[i] = { status: 'fulfilled', value };
          })
          .catch(reason => {
            result[i] = { status: 'rejected', reason };
          })
          .finally(() => {
            count++;
            if (count === promises.length) {
              resolve(result);
            }
          });
      });
    });
  }

  withResolvers() {
    let resolve, reject;
    const promise = new Promise((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  }

  try(fn: Function, ...args: any[]) {
    return new Promise((resolve, reject) => {
      try {
        resolve(fn(...args))
      } catch (err) {
        reject(err);
      }
    });
  }
}

// promise 的解决过程
function resolvePromise<T>(promise2: Promise2025<T>, x: T | PromiseLike<T>, resolve: Resolve<T>, reject: Reject) {
  if (promise2 === x) {
    return reject(new TypeError('循环引用'))
  }
  if (x instanceof Promise2025) {
    x.then(y => {
      resolvePromise(promise2, y, resolve, reject)
    }, reject)
  } else if (x !== null && (typeof x === 'object' || typeof x === 'function')) { 
    let then: PromiseLike<T>['then'] | undefined = undefined
    try {
      then = (x as PromiseLike<T>).then
    } catch (e) {
      reject(e)
    }
    if (typeof then === 'function') { 
      let called = false
      try {
        then.call(x, ((y: T | PromiseLike<T>) => {
          if (called) return
          called = true
          resolvePromise(promise2, y, resolve, reject)
        }), ((r: any) => {
          if (called) return
          called = true
          reject(r)
        }))
      } catch (e) {
        // 如果 `resolvePromise` 或 `rejectPromise` 已经被调用，则忽略它
        if (called) return
        //否则，使用 `e` 作为原因拒绝 `promise` 。
        reject(e)
      }
    } else {
      // 如果 `then` 不是一个函数，则用 `x` 满足 `promise`
      resolve(x)
    }
  } else {
    // 如果 x 不是一个对象或函数，则用 x 满足 promise 。
    resolve(x)
  }
}

module.exports = Promise2025
