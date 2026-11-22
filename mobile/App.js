import { NavigationContainer, DefaultTheme, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ThemeProvider, useTheme } from "./src/theme/ThemeContext";
import GradientBackground from "./src/components/GradientBackground";
import { CartProvider } from "./src/context/CartContext";
import { ToastProvider } from "./src/components/Toast";
import HomeScreen from "./src/screens/HomeScreen";
import ProductsScreen from "./src/screens/ProductsScreen";
import CategoryScreen from "./src/screens/CategoryScreen";
import ContactScreen from "./src/screens/ContactScreen";
import AdminScreen from "./src/screens/AdminScreen";
import LoginScreen from "./src/screens/LoginScreen";
import CartScreen from "./src/screens/CartScreen";
import CheckoutScreen from "./src/screens/CheckoutScreen";
import AdminListScreen from "./src/screens/AdminListScreen";
import EmployeeScreen from "./src/screens/EmployeeScreen";

const Stack = createNativeStackNavigator();

function AppNavigator() {
  const { dark } = useTheme();
  return (
    <GradientBackground dark={dark}>
      <NavigationContainer
        theme={
          dark
            ? { ...DarkTheme, colors: { ...DarkTheme.colors, background: "transparent", card: "transparent" } }
            : { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: "transparent", card: "transparent" } }
        }
      >
        <Stack.Navigator
          screenOptions={{ headerShown: false, cardStyle: { backgroundColor: "transparent" } }}
        >
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Products" component={ProductsScreen} />
          <Stack.Screen name="Category" component={CategoryScreen} />
          <Stack.Screen name="Contact" component={ContactScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Cart" component={CartScreen} />
          <Stack.Screen name="Checkout" component={CheckoutScreen} />
          <Stack.Screen name="Admin" component={AdminScreen} />
          <Stack.Screen name="AdminList" component={AdminListScreen} />
          <Stack.Screen name="Employee" component={EmployeeScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </GradientBackground>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <CartProvider>
        <ToastProvider>
          <AppNavigator />
        </ToastProvider>
      </CartProvider>
    </ThemeProvider>
  );
}
