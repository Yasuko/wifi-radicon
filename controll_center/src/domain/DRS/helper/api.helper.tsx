import { getConfig } from "@/config";

export const callLEDOn = async () => await fetchAPI("LED_ON");
export const callLEDOff = async () => await fetchAPI("LED_OFF");
export const callServo1On = async () => await fetchAPI("SERVO1_ON");
export const callServo1Off = async () => await fetchAPI("SERVO1_OFF");
export const callSound1 = async () => await fetchAPI("PLAY_SOUND1");
export const callSound2 = async () => await fetchAPI("PLAY_SOUND2");

const fetchAPI = async (endpoint: string) => {

	//const drsApiUrl = "http://192.168.11.2";
	const drsApiUrl = getConfig("DRSApiUrl");

	try {
		const response = await fetch(`${drsApiUrl}/${endpoint}`, {
			method: "GET",
		});
		if (response.ok) {
			return response.json();
		} else {
			console.error("Network response was not ok");
			return {
				error: true,
				message: "Network response was not ok",
			};
		}
	} catch (error) {
		console.error("Fetch error:", error);
		return {
			error: true,
			message: "Fetch error",
		};
	}
};
