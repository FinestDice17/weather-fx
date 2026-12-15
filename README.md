# Weather FX

| | | |
|:---:|:---:|:---:|
| ![Rain](https://raw.githubusercontent.com/FinestDice17/weather-fx/main/images/rain.jpg) | ![Pouring](https://raw.githubusercontent.com/FinestDice17/weather-fx/main/images/pouring.jpg) | ![Snow](https://raw.githubusercontent.com/FinestDice17/weather-fx/main/images/snow.jpg) |
| **Rain** | **Pouring** | **Snow** |
| ![Sleet](https://raw.githubusercontent.com/FinestDice17/weather-fx/main/images/sleet.jpg) | ![Hail](https://raw.githubusercontent.com/FinestDice17/weather-fx/main/images/hail.jpg) | ![Storm](https://raw.githubusercontent.com/FinestDice17/weather-fx/main/images/storm.jpg) |
| **Sleet** | **Hail** | **Storm** |
| ![Fog](https://raw.githubusercontent.com/FinestDice17/weather-fx/main/images/fog.jpg) | | |
| **Fog** | | |

*Screenshots are rendered from the real effect code on a sample dashboard.*

A short weather effect over your Home Assistant dashboards, played when you open Home Assistant and based on your real weather entity.

| Weather state | Effect |
|---|---|
| `rainy` | Falling rain with drops landing and sliding down the "glass" |
| `pouring` | Heavier rain |
| `snowy` | Drifting snow, with flakes that land on the screen and melt |
| `snowy-rainy` | Rain and snow mixed |
| `hail` | Fast white pellets with impact rings |
| `lightning`, `lightning-rainy` | Heavy rain with lightning flashes |
| `fog` | Soft drifting mist |

Other states (sunny, cloudy, clear-night and so on) show nothing.

The effect lasts about 6 seconds and then fades out. It plays when a dashboard loads, and again when you come back to the app after being away for 5 minutes or more. It is skipped when the device has "Reduce motion" turned on. It works only on dashboards (not on Home Assistant's settings pages).

## Install

1. Open **Settings → Marketplace**, search for **Weather FX**, and select **Install**. (Until it is in the catalog, use **Add from link** with this repository's GitHub address, category **Dashboard**.)
2. Reload your browser or the app when asked.

That's it. The effect works with no card and no configuration.

## Turn it on or off

Add the switch card to any dashboard:

```yaml
type: custom:weather-fx-card
```

It has an on/off switch and a Preview button. The switch applies to the device you are using, so you can leave it on for your phone and off for a wall tablet.

## Other settings (optional)

Settings are stored per device. Run these in the browser console on that device.

```js
localStorage.setItem('weatherfx-entity', 'weather.my_station'); // use a specific weather entity
localStorage.setItem('weatherfx-disabled', '1');                // turn the effect off on this device
localStorage.removeItem('weatherfx-disabled');                  // turn it back on
```

By default it uses `weather.home` if you have it, otherwise the first weather entity it finds.

## Preview

Add `?wfx=` to any dashboard address, for example `/lovelace/0?wfx=snow`. Values: `rain`, `pouring`, `snow`, `sleet`, `hail`, `storm`, `fog`, or `now` for the effect that matches the current weather.

## License

MIT
