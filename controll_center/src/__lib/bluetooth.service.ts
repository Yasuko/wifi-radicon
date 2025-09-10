import { getConfig } from "@/config"


export class BluetoothService {
    private static instance: BluetoothService

    private SERVICE_UUID = getConfig<string>("SERVICE_UUID")
    private CHARACTERISTIC_UUID = getConfig<string>("CHARACTERISTIC_UUID")

    private Device: any
    private Characteristic: any
    private ReadBuffer: string[] = []

    private readCallBack: (res: any) => any = (res) => {return false}
    private disconnectCallBack: (res: any) => any = (res) => {return false}
    private namePrefix = 'Super_HELL_Met'
    //private namePrefix: string = 'ESP32_IO'

    public static call(): BluetoothService {
        if (!this.instance) {
            this.instance = new BluetoothService();
        }
        return this.instance;
    }

    public constructor() {
        this.SERVICE_UUID = getConfig<string>("SERVICE_UUID")
        this.CHARACTERISTIC_UUID = getConfig<string>("CHARACTERISTIC_UUID")
    }

    public setReadCallBack(callBack: (res: any) => any): BluetoothService {
        this.readCallBack = callBack
        return this
    }

    public setDisconnectCallBack(callBack: (res: any) => any): BluetoothService {
        this.disconnectCallBack = callBack
        return this
    }

    public setNamePrefix(namePrefix: string): BluetoothService {
        this.namePrefix = namePrefix
        return this
    }

    public getCharacteristic(): any {
        return this.Characteristic
    }

    public async connect(): Promise<boolean> {
        try {
            let result = true
            if (!('bluetooth' in navigator) || (navigator as any).bluetooth === undefined) {
                //throw new Error('Web Bluetooth API is not available.\n' +
                //    'Please make sure the Web Bluetooth flag is enabled.')
                console.error('Web Bluetooth API is not available')
                return false
            }
            await this.setupDevice()
            const server = await this.setupServer()
            const service = await this.setupService(server)
            result = await this.setupCharacteristic(service)

            return true
        } catch (error) {
            console.log(error);
            return false
        }
    }

    private async setupDevice(): Promise<any> {
        if ('bluetooth' in navigator === false) {
            console.error('Web Bluetooth API is not available')
            return false
        }
        const bluetooth = (navigator as any).bluetooth;
        if (!bluetooth || typeof bluetooth.requestDevice !== 'function') {
            console.error('Web Bluetooth API requestDevice is not available')
            return false
        }
        this.Device = await bluetooth.requestDevice({
            //acceptAllDevices: true,
            filters: [
                //{ services: [this.SERVICE_UUID] },
                { namePrefix: this.namePrefix }
            ],
            optionalServices: [0x1801, this.SERVICE_UUID]
    }).catch((error: unknown) => {
            console.log(error)
            return false
        })
        if (!this.Device) return false
        return true
    }

    private async setupServer(): Promise<any> {
        const server =
        await this.Device.gatt
                .connect()
                .catch((error: unknown) => {
                    console.error(error)
                    return false
                })
        if (!server) return false
        return server
    }

    private async setupService(server: any): Promise<any> {
        const service =
        await server
                .getPrimaryService(this.SERVICE_UUID)
                .catch((error: unknown) => {
                    console.error(error)
                    return false
                })
        if (!service) return false
        return service
    }

    private async setupCharacteristic(service: any): Promise<boolean> {
        this.Characteristic =
        await service
                //.getCharacteristic(this.CHARACTERISTIC_UUID)
                .getCharacteristic(this.CHARACTERISTIC_UUID)
                .catch((error: unknown) => {
                    console.error(error)
                    return false
                })
        console.log(this.Characteristic)
        if (!this.Characteristic) return false
        return true
    }

    private onDisconnected(event: any) {
        if (this.disconnectCallBack) {
            this.disconnectCallBack(event)
        }
        console.log('Device is disconnected.')
    }
        
    public async disconnect() {
        if (!this.Device) {
            return false
        }
        if (this.Device.gatt.connected) {
            await this.Device.gatt.disconnect()
        }
        console.log('Device is disconnected.')
        return true
    }

    public async write(data: string) {
        try {
            const encoder = new TextEncoder();
            await this.Characteristic.writeValue(encoder.encode(data));
        } catch (error) {
            console.log(error);
        }
    }

    public async read() {
        try {
            const decoder = new TextDecoder();
            const value = await this.Characteristic.readValue();
            if (this.readCallBack) {
                this.readCallBack(decoder.decode(value))
            }
            return decoder.decode(value);
        } catch (error) {
            console.log(error);
        }
    }
}