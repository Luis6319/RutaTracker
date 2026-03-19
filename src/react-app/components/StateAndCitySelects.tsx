import { useState, useEffect } from 'react';

// Mexican states and their main cities
const MEXICAN_STATES_AND_CITIES = {
  'Aguascalientes': ['Aguascalientes', 'Asientos', 'Calvillo', 'Cosío', 'Jesús María', 'Pabellón de Arteaga', 'Rincón de Romos', 'San José de Gracia', 'Tepezalá', 'El Llano', 'San Francisco de los Romo'],
  'Baja California': ['Tijuana', 'Mexicali', 'Ensenada', 'Playas de Rosarito', 'Tecate'],
  'Baja California Sur': ['La Paz', 'Los Cabos', 'Loreto', 'Comondú', 'Mulegé'],
  'Campeche': ['Campeche', 'Carmen', 'Champotón', 'Hecelchakán', 'Hopelchén', 'Palizada', 'Tenabo', 'Escárcega', 'Calakmul', 'Candelaria', 'Dzitbalché'],
  'Chiapas': ['Tuxtla Gutiérrez', 'San Cristóbal de las Casas', 'Tapachula', 'Comitán de Domínguez', 'Palenque', 'Villaflores', 'Tonalá', 'Yajalón', 'Ocosingo'],
  'Chihuahua': ['Chihuahua', 'Ciudad Juárez', 'Delicias', 'Parral', 'Cuauhtémoc', 'Nuevo Casas Grandes', 'Camargo', 'Jiménez'],
  'Ciudad de México': ['Álvaro Obregón', 'Azcapotzalco', 'Benito Juárez', 'Coyoacán', 'Cuajimalpa de Morelos', 'Cuauhtémoc', 'Gustavo A. Madero', 'Iztacalco', 'Iztapalapa', 'La Magdalena Contreras', 'Miguel Hidalgo', 'Milpa Alta', 'Tláhuac', 'Tlalpan', 'Venustiano Carranza', 'Xochimilco'],
  'Coahuila': ['Saltillo', 'Torreón', 'Monclova', 'Piedras Negras', 'Acuña', 'Ramos Arizpe', 'Sabinas', 'Frontera'],
  'Colima': ['Colima', 'Manzanillo', 'Tecomán', 'Villa de Álvarez', 'Armería', 'Coquimatlán', 'Cuauhtémoc', 'Ixtlahuacán', 'Minatitlán', 'Comala'],
  'Durango': ['Durango', 'Gómez Palacio', 'Lerdo', 'Santiago Papasquiaro', 'Vicente Guerrero', 'Guadalupe Victoria'],
  'Estado de México': ['Toluca', 'Ecatepec de Morelos', 'Nezahualcóyotl', 'Naucalpan de Juárez', 'Tlalnepantla de Baz', 'Chimalhuacán', 'Cuautitlán Izcalli', 'Atizapán de Zaragoza', 'Tultitlán', 'Chalco', 'Ixtapaluca', 'Valle de Chalco Solidaridad', 'Nicolás Romero', 'Tecámac', 'Coacalco de Berriozábal'],
  'Guanajuato': ['León', 'Irapuato', 'Celaya', 'Salamanca', 'Guanajuato', 'San Miguel de Allende', 'Pénjamo', 'Valle de Santiago', 'Acámbaro', 'Silao de la Victoria'],
  'Guerrero': ['Acapulco de Juárez', 'Chilpancingo de los Bravo', 'Iguala de la Independencia', 'Taxco de Alarcón', 'Zihuatanejo de Azueta', 'Tlapa de Comonfort'],
  'Hidalgo': ['Pachuca de Soto', 'Tulancingo de Bravo', 'Huejutla de Reyes', 'Tizayuca', 'Ixmiquilpan', 'Tula de Allende'],
  'Jalisco': ['Guadalajara', 'Zapopan', 'Tlaquepaque', 'Tonalá', 'Puerto Vallarta', 'Tlajomulco de Zúñiga', 'El Salto', 'Zapotlán el Grande'],
  'Michoacán': ['Morelia', 'Uruapan', 'Zamora', 'Lázaro Cárdenas', 'Apatzingán', 'La Piedad', 'Hidalgo'],
  'Morelos': ['Cuernavaca', 'Jiutepec', 'Temixco', 'Cuautla', 'Emiliano Zapata', 'Yautepec'],
  'Nayarit': ['Tepic', 'Bahía de Banderas', 'Xalisco', 'Santiago Ixcuintla', 'Tuxpan', 'Compostela'],
  'Nuevo León': ['Monterrey', 'Guadalupe', 'San Nicolás de los Garza', 'Escobedo', 'Apodaca', 'Santa Catarina', 'San Pedro Garza García', 'Cadereyta Jiménez'],
  'Oaxaca': ['Oaxaca de Juárez', 'Salina Cruz', 'Tuxtepec', 'Juchitán de Zaragoza', 'Huajuapan de León', 'Puerto Escondido'],
  'Puebla': ['Puebla', 'Tehuacán', 'San Martín Texmelucan', 'Atlixco', 'Cholula', 'Huauchinango'],
  'Querétaro': ['Santiago de Querétaro', 'San Juan del Río', 'Corregidora', 'El Marqués', 'Tequisquiapan'],
  'Quintana Roo': ['Cancún', 'Chetumal', 'Playa del Carmen', 'Cozumel', 'Tulum', 'Felipe Carrillo Puerto'],
  'San Luis Potosí': ['San Luis Potosí', 'Soledad de Graciano Sánchez', 'Ciudad Valles', 'Matehuala', 'Rioverde'],
  'Sinaloa': ['Culiacán', 'Mazatlán', 'Los Mochis', 'Guasave', 'Guamúchil', 'Navolato'],
  'Sonora': ['Hermosillo', 'Ciudad Obregón', 'Nogales', 'San Luis Río Colorado', 'Navojoa', 'Guaymas'],
  'Tabasco': ['Villahermosa', 'Cárdenas', 'Comalcalco', 'Huimanguillo', 'Macuspana', 'Cunduacán'],
  'Tamaulipas': ['Reynosa', 'Matamoros', 'Nuevo Laredo', 'Tampico', 'Ciudad Victoria', 'Ciudad Madero'],
  'Tlaxcala': ['Tlaxcala', 'Apizaco', 'Huamantla', 'San Pablo del Monte', 'Chiautempan'],
  'Veracruz': ['Veracruz', 'Xalapa', 'Coatzacoalcos', 'Córdoba', 'Poza Rica', 'Orizaba', 'Minatitlán', 'Boca del Río'],
  'Yucatán': ['Mérida', 'Kanasín', 'Umán', 'Progreso', 'Valladolid', 'Tizimín'],
  'Zacatecas': ['Zacatecas', 'Fresnillo', 'Guadalupe', 'Jerez', 'Río Grande', 'Sombrerete']
};

interface StateAndCitySelectsProps {
  selectedState: string;
  selectedCity: string;
  onStateChange: (state: string) => void;
  onCityChange: (city: string) => void;
  disabled?: boolean;
  required?: boolean;
}

export default function StateAndCitySelects({
  selectedState,
  selectedCity,
  onStateChange,
  onCityChange,
  disabled = false,
  required = false
}: StateAndCitySelectsProps) {
  const [availableCities, setAvailableCities] = useState<string[]>([]);

  useEffect(() => {
    if (selectedState && MEXICAN_STATES_AND_CITIES[selectedState as keyof typeof MEXICAN_STATES_AND_CITIES]) {
      setAvailableCities(MEXICAN_STATES_AND_CITIES[selectedState as keyof typeof MEXICAN_STATES_AND_CITIES]);
      // Reset city if it's not valid for the new state
      if (selectedCity && !MEXICAN_STATES_AND_CITIES[selectedState as keyof typeof MEXICAN_STATES_AND_CITIES].includes(selectedCity)) {
        onCityChange('');
      }
    } else {
      setAvailableCities([]);
      onCityChange('');
    }
  }, [selectedState, selectedCity, onCityChange]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Estado
        </label>
        <select
          value={selectedState}
          onChange={(e) => onStateChange(e.target.value)}
          required={required}
          disabled={disabled}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
        >
          <option value="">Seleccionar estado</option>
          {Object.keys(MEXICAN_STATES_AND_CITIES).map(state => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Ciudad
        </label>
        <select
          value={selectedCity}
          onChange={(e) => onCityChange(e.target.value)}
          required={required}
          disabled={disabled || !selectedState || availableCities.length === 0}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
        >
          <option value="">Seleccionar ciudad</option>
          {availableCities.map(city => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
