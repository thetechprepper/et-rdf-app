import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActionButton,
  Button,
  ButtonGroup,
  defaultTheme,
  Content,
  Dialog,
  DialogTrigger,
  Divider,
  Flex,
  Heading,
  Item,
  ListBox,
  Picker,
  Provider,
  Text,
  View,
} from '@adobe/react-spectrum';
import Crosshairs from '@spectrum-icons/workflow/Crosshairs';
import InfoOutline from '@spectrum-icons/workflow/InfoOutline';
import Minimize from '@spectrum-icons/workflow/Minimize';
import ShowMenu from '@spectrum-icons/workflow/ShowMenu';
import { Map, Marker, ZoomControl } from 'pigeon-maps';
import './App.css';

function App() {

  const API_HOST = import.meta.env.VITE_API_HOST || 'http://localhost:1981';
  const MAP_HOST = import.meta.env.VITE_MAP_HOST || 'http://localhost:8000';

  const [myPosition, setMyPosition] = useState([33.0, -112.0]);
  const [center, setCenter] = useState([33.0, -112.0]);
  const [zoom, setZoom] = useState(10);

  const [useFallback, setUseFallback] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const fetchDefaultGrid = async () => {
      try {
        const response = await fetch(`${API_HOST}/api/geo/position`);
        if (!response.ok) throw new Error('Failed to fetch default location from et-api');
        const data = await response.json();
        if (data.lat && data.lon) {
          setMyPosition([data.lat, data.lon]);
          setCenter([data.lat, data.lon]);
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
        setUseFallback(true);s
      }
    }

    fetchMapServices();
  }, []);

  const mapTiler = useCallback(
    (x, y, z, dpr) => {
      if (useFallback) {
        return `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
      }
      if (!tileBaseUrl) return '';
      return `${tileBaseUrl}/tiles/${z}/${x}/${y}.png`;
    },
    [tileBaseUrl, useFallback]
  );

  return (
    <Provider theme={defaultTheme}>
      <Flex direction="column" height="100vh">
        {/* Content: Sidebar + Map */}
        <Flex direction="row" flexGrow={1}>
          {/* Sidebar */}
          {sidebarOpen && (
            <View width="50%" backgroundColor="gray-100" padding="size-200">
              <Flex direction="column" gap="size-200">
		<Flex direction="row" gap="size-200">
                  <ActionButton onPress={() => setSidebarOpen(false)} aria-label="Hide Panel">
                    <Minimize/><Text>Hide</Text>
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
                        }
                      } catch (err) {
                        console.warn('Could not fetch current position:', err);
                      }
                    }}
                  >
                    <Crosshairs/><Text>My Position</Text>
                  </ActionButton>
                </Flex>
              </Flex>
            </View>
          )}

          {/* Toggle Button if Sidebar is hidden */}
          {!sidebarOpen && (
            <View backgroundColor="gray-100" padding="size-100">

              <Flex direction="column" gap="size-200">
                <ActionButton onPress={() => setSidebarOpen(true)} aria-label="Show Panel">
                  <ShowMenu />
                </ActionButton>
              </Flex>
            </View>
          )}

          {/* Map */}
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
                setCenter(center) 
                setZoom(zoom) 
              }} 
            >

              <ZoomControl />
              <Marker anchor={myPosition}>
	        <div className="my-position-marker" />
	      </Marker>

            </Map>
          </View>
        </Flex>
      </Flex>
    </Provider>
  )
}

export default App
