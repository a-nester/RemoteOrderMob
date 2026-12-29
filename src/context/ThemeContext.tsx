import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Theme = 'light' | 'dark' | 'system';

/**
 * RemoteOrder Ecosystem Brand Palette
 * Principle: "One Core — Adaptive Shell"
 *
 * - Core / Web (ERP & Office): Deep Indigo (#2E3192 / #3730A3)
 * - Mobile (Field Sales / Offline-First): Dynamic Cyan-Sky (#0EA5E9 / #06B6D4)
 * - Client (B2B Portal): Calm Teal-Emerald (#0D9488 / #10B981)
 * - Semantic Statuses: strictly for UI notifications & sync queue states
 */
export const BRAND_PALETTE = {
    core: {
        primary: '#2E3192',
        primaryMid: '#3730A3',
        primaryDarkMode: '#818CF8',
        ink: '#0F172A',
    },
    mobile: {
        primary: '#0EA5E9',
        accent: '#06B6D4',
        accentDarkMode: '#22D3EE',
        markIndigo: '#2E3192',
    },
    client: {
        primary: '#0D9488',
        accent: '#10B981',
        accentDarkMode: '#2DD4BF',
    },
    semantic: {
        success: '#16A34A', // Synced / Posted
        warning: '#D97706', // Offline Queue / Draft
        error: '#DC2626',   // Sync Failed / Debt
        info: '#0EA5E9',    // Syncing
    },
} as const;

interface ThemeContextType {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    isDark: boolean;
    colors: {
        background: string;
        text: string;
        textMuted: string;
        card: string;
        border: string;
        primary: string;
        primaryDeep: string;
        accent: string;
        clientPrimary: string;
        clientAccent: string;
        success: string;
        warning: string;
        danger: string;
        info: string;
    };
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
    const systemScheme = useColorScheme();
    const [theme, setTheme] = useState<Theme>('system');

    useEffect(() => {
        loadTheme();
    }, []);

    const loadTheme = async () => {
        try {
            const savedTheme = await AsyncStorage.getItem('user-theme');
            if (savedTheme) setTheme(savedTheme as Theme);
        } catch (error) {
            console.error('Failed to load theme:', error);
        }
    };

    const handleSetTheme = async (newTheme: Theme) => {
        setTheme(newTheme);
        try {
            await AsyncStorage.setItem('user-theme', newTheme);
        } catch (error) {
            console.error('Failed to save theme:', error);
        }
    };

    const isDark = theme === 'system' ? systemScheme === 'dark' : theme === 'dark';

    const colors = {
        background: isDark ? '#0F172A' : '#F1F5F9',
        text: isDark ? '#F8FAFC' : '#0F172A',
        textMuted: isDark ? '#94A3B8' : '#475569',
        card: isDark ? '#1E293B' : '#FFFFFF',
        border: isDark ? '#334155' : '#E2E8F0',
        primary: isDark ? '#6366F1' : '#3730A3',
        primaryDeep: '#2E3192',
        accent: isDark ? '#22D3EE' : '#06B6D4',
        clientPrimary: isDark ? '#2DD4BF' : '#0D9488',
        clientAccent: '#10B981',
        success: BRAND_PALETTE.semantic.success,
        warning: BRAND_PALETTE.semantic.warning,
        danger: BRAND_PALETTE.semantic.error,
        info: BRAND_PALETTE.semantic.info,
    };

    return (
        <ThemeContext.Provider value={{ theme, setTheme: handleSetTheme, isDark, colors }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) throw new Error('useTheme must be used within a ThemeProvider');
    return context;
};
