import { jest } from '@jest/globals';

const Usuario = { findOne: jest.fn(), create: jest.fn() };

jest.unstable_mockModule('../src/models/usuarios.js', () => ({
    __esModule: true,
    default: Usuario
}));

const { createPropietario } = await import("../src/services/usuarios.service");


describe('Creación de usuario de contacto', () => {

    const example = {
        nombre: "El",
        apellido: "Pepo",
        email: "Pepo@gmail.com",
        telefono: "280 466-9641"
    };

    beforeEach(() => jest.clearAllMocks());

    test('happyTest: Creación del propietario (devuelve id nuevo)', async () => {
        Usuario.findOne.mockReturnValueOnce({
            lean: () => Promise.resolve(null)
        });
        Usuario.create.mockResolvedValueOnce({ _id: 'new-1' });

        const id = await createPropietario(example);

        expect(Usuario.findOne).toHaveBeenCalledTimes(1);
        expect(Usuario.create).toHaveBeenCalledWith(
            expect.objectContaining({
                email: "pepo@gmail.com",
                telefono: "2804669641",
                rol: "PROPIETARIO"
            }),
        );
        expect(id).toBe('new-1');
    });

    test('Reutilización del usuario por email y telefono repetido (PROPIETARIO)', async () => {
        Usuario.findOne.mockReturnValueOnce({
            lean: () => Promise.resolve({ _id: 'prop-1', rol: 'PROPIETARIO'}),
        });
        
        const id = await createPropietario(example);

        expect(Usuario.create).not.toHaveBeenCalled();
        expect(id).toBe('prop-1');
    });

    test('Error 409: email y telefono pertenecientes a un INSPECTOR', async () => {
        Usuario.findOne.mockReturnValueOnce({
            lean: () => Promise.resolve({ _id: 'insp-1', rol: 'INSPECTOR'})
        });
        await expect(createPropietario(example)).rejects.toMatchObject({status: 409});
    });

});