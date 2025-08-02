import React, { useCallback, useEffect, useState } from 'react';
import {
  ActionButton,
  defaultTheme,
  Flex,
  NumberField,
  Provider,
  Text,
  View,
} from '@adobe/react-spectrum';
import Crosshairs from '@spectrum-icons/workflow/Crosshairs';
import Minimize from '@spectrum-icons/workflow/Minimize';
import ShowMenu from '@spectrum-icons/workflow/ShowMenu';
import { Map, Marker, ZoomControl, GeoJson } from 'pigeon-maps';
import { computeDestinationPoint } from 'geolib';
import './App.css';

function App() {
  const API_HOST = import.meta.env.VITE_API_HOST || 'http://localhost:1981';
  const MAP_HOST = import.meta.env.VITE_MAP_HOST || 'http://localhost:8000';

  const [myPosition, setMyPosition] = useState([33.0, -112.0]);
  const [center, setCenter] = useState([33.0, -112.0]);
  const [zoom, setZoom] = useState(10);
  const [useFallback, setUseFallback] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [features, setFeatures] = useState([]);

  const [formLat, setFormLat] = useState(33.0);
  const [formLon, setFormLon] = useState(-112.0);

  useEffect(() => {
    const fetchDefaultGrid = async () => {
      try {
        const response = await fetch(`${API_HOST}/api/geo/position`);
        if (!response.ok) throw new Error('Failed to fetch default location from et-api');
        const data = await response.json();
        if (data.lat && data.lon) {
          setMyPosition([data.lat, data.lon]);
          setCenter([data.lat, data.lon]);
          setFormLat(data.lat);
          setFormLon(data.lon);
        }
      } catch (err) {
        console.warn('Could not load default location from GPS or user config:', err);
      }
    };
    fetchDefaultGrid();
  }, []);

  const [tileBaseUrl, setTileBaseUrl] = useState(null);

  useEffect(() => {
    async function fetchMapServices() {
      try {
        const response = await fetch(`${MAP_HOST}/services`);
        const services = await response.json();
        if (services.length > 0) {
          setTileBaseUrl(services[0].url);
        } else {
          console.warn('No map tile services found.');
          setUseFallback(true);
        }
      } catch (err) {
        console.error('Failed to fetch map services:', err);
        setUseFallback(true);
      }
    }
    fetchMapServices();
  }, []);

  const mapTiler = useCallback((x, y, z, dpr) => {
    if (useFallback) {
      return `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
    }
    if (!tileBaseUrl) return '';
    return `${tileBaseUrl}/tiles/${z}/${x}/${y}.png`;
  }, [tileBaseUrl, useFallback]);

  const handleBearingSubmit = ({ lat, lon, bearing }) => {
    const start = { latitude: lat, longitude: lon };
    const forward = computeDestinationPoint(start, 50 * 1609.34, bearing);
    const reverse = computeDestinationPoint(start, 50 * 1609.34, (bearing + 180) % 360);

    const forwardFeature = {
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [
          [lon, lat],
          [forward.longitude, forward.latitude]
        ]
      },
      properties: { bearing, direction: 'forward' }
    };

    const reverseFeature = {
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [
          [lon, lat],
          [reverse.longitude, reverse.latitude]
        ]
      },
      properties: { bearing: (bearing + 180) % 360, direction: 'reverse' }
    };

    setFeatures(prev => [...prev, forwardFeature, reverseFeature]);
  };

  const BearingInputForm = ({ lat, lon, setLat, setLon, onSubmit }) => {
    const [bearing, setBearing] = useState(90);

    return (
      <Flex direction="column" gap="size-100">
        <NumberField label="Latitude" value={lat} onChange={setLat} />
        <NumberField label="Longitude" value={lon} onChange={setLon} />
        <NumberField label="Bearing (°)" value={bearing} onChange={setBearing} />
        <ActionButton onPress={() => {
          console.debug('Submitting bearing input:', { lat, lon, bearing });
          onSubmit({ lat, lon, bearing });
        }}>
          <Text>Plot Line</Text>
        </ActionButton>
      </Flex>
    );
  };

  return (
    <Provider theme={defaultTheme}>
      <Flex direction="column" height="100vh">
        <Flex direction="row" flexGrow={1}>
          {sidebarOpen && (
            <View width="size-3600" backgroundColor="gray-100" padding="size-200">
              <Flex direction="column" gap="size-200">
                <Flex direction="row" gap="size-200">
                  <ActionButton onPress={() => setSidebarOpen(false)} aria-label="Hide Panel">
                    <Minimize /><Text>Hide</Text>
                  </ActionButton>
                  <ActionButton
                    aria-label="Recenter"
                    onPress={async () => {
                      try {
                        const response = await fetch(`${API_HOST}/api/geo/position`);
                        if (!response.ok) throw new Error('Failed to fetch position');
                        const data = await response.json();
                        if (data.lat && data.lon) {
                          setMyPosition([data.lat, data.lon]);
                          setCenter([data.lat, data.lon]);
                          setFormLat(data.lat);
                          setFormLon(data.lon);
                        }
                      } catch (err) {
                        console.warn('Could not fetch current position:', err);
                      }
                    }}
                  >
                    <Crosshairs /><Text>My Position</Text>
                  </ActionButton>
                </Flex>
                <BearingInputForm
                  lat={formLat}
                  lon={formLon}
                  setLat={setFormLat}
                  setLon={setFormLon}
                  onSubmit={handleBearingSubmit}
                />

                <ActionButton
                  variant="negative"
                  onPress={() => setFeatures([])}
                >
                  <Text>Clear Lines</Text>
                </ActionButton>
              </Flex>
            </View>
          )}

          {!sidebarOpen && (
            <View backgroundColor="gray-100" padding="size-100">
              <Flex direction="column" gap="size-200">
                <ActionButton onPress={() => setSidebarOpen(true)} aria-label="Show Panel">
                  <ShowMenu />
                </ActionButton>
              </Flex>
            </View>
          )}

          <View flexGrow={1}>
            <Map
              attributionPrefix="The Tech Prepper | Pigeon Maps"
              provider={mapTiler}
              height="100%"
              center={center}
              zoom={zoom}
              minZoom={2}
              maxZoom={11}
              onBoundsChanged={({ center, zoom }) => {
                setCenter(center);
                setZoom(zoom);
              }}
            >
              <ZoomControl />
              <Marker anchor={myPosition}>
	  {/*<div className="my-position-marker" />*/}
              </Marker>
              <GeoJson
                data={{ type: 'FeatureCollection', features }}
                styleCallback={(feature) => ({
                  stroke: feature.properties.direction === 'forward' ? 'green' : 'red',
                  strokeWidth: 2,
                  fillOpacity: 0
                })}
              />
            </Map>
          </View>
        </Flex>
      </Flex>
    </Provider>
  );
}

export default App;
