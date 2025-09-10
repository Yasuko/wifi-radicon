/**
 * Simple runtime type inspector.
 * Wraps Object.prototype.toString to get a stable type string.
 */
export class DataTypeHelper {
    private static instance: DataTypeHelper;

    private file: any;
    private result = '';

    public static call(): DataTypeHelper {
        if (!DataTypeHelper.instance) {
            DataTypeHelper.instance = new DataTypeHelper();
        }
        return DataTypeHelper.instance;
    }

    /** Set target value to inspect. */
    public setFile(file: any): DataTypeHelper {
        this.file = file;
        return this;
    }

    /** Get last inspection result. */
    public getResult(): string {
        return this.result;
    }

    /** Inspect the type of current target value. */
    public check(): DataTypeHelper {
        const to = Object.prototype.toString;
        const r = to.call(this.file).replace('[object ', '').replace(']', '');
        console.log(r);
        this.result = r;
        return this;
    }

    /** Check if last inspection result matches the expected type. */
    public checkType(type: string): boolean {
        this.check();
        return this.result === type ? true : false;
    }
}
