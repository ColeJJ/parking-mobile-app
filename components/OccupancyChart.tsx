// @ts-ignore
import * as React from 'react';
import {View, Text} from 'react-native';
import {LineChart} from 'react-native-chart-kit';
import {Dimensions} from 'react-native';

const screenWidth = Dimensions.get("window").width;

type DataPoint = {
  time: string;
  occupancy: number;
};

type Props = {
  data: DataPoint[];
  city: string;
};

const OccupancyChart: React.FC<Props> = ({data, city}) => {
  return (
      <View>
        <Text style={{fontSize: 16, marginBottom: 10}}>{city} Auslastung</Text>
        <LineChart
            data={{
              labels: data.map(p => p.time),
              datasets: [{data: data.map(p => p.occupancy * 100)}],
            }}
            width={screenWidth - 32}
            height={220}
            yAxisSuffix="%"
            chartConfig={{
              backgroundGradientFrom: "#ffffff",
              backgroundGradientTo: "#ffffff",
              color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})`,
              labelColor: () => "#333",
            }}
            bezier
            style={{borderRadius: 8}}
        />
      </View>
  );
};

export default OccupancyChart;